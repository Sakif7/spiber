"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { phoneHref, type CompanyDetails } from "@/lib/site-content/company";
import { markFor, readMarks } from "@/lib/site-content/marks";
import { useCompany } from "@/lib/site-content/use-site";
import {
  isEditorMessage,
  postTo,
  type FrameMode,
  type FromFrame,
  type MarkedText,
  type Selection,
  type ToFrame,
} from "./protocol";

/**
 * Where a marked string can sit besides a text node. `data-site-text` is for a
 * component that splits its string into words or animates it away.
 */
const ATTRIBUTES = [
  "placeholder",
  "aria-label",
  "alt",
  "title",
  "data-site-text",
] as const;

/** What can carry a label of its own, in its text or an attribute. */
const CONTROL =
  "a,button,input,textarea,select,label,summary,[role=button],[role=tab],[role=menuitem]";

/** Longer than any button's label with its marks: a container, not a label. */
const LABEL_TEXT_LIMIT = 2000;

/**
 * Text a visitor never reads. Next's data scripts hold the whole marked
 * catalogue in one string of hundreds of KB, which once froze the page.
 */
const NOT_PAGE_TEXT = "script,style,noscript,template,[data-site-editor]";

const FENCE = "⁠";

/**
 * What the preview may still send: staying signed in, and the editor's own cart so
 * its filled states can be seen. Nothing else leaves it. The record behind a page
 * here can be a real customer's, and Browse mode makes its buttons live.
 */
const PREVIEW_MAY_SEND =
  /^\/api\/(auth\/(refresh|renew)|cart|wishlist|quote-list|coupons\/validate|checkout\/quote)(\/|$)/;

const plainWords = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Everything the company details put on a page, in any language. Those values are
 * read in many places, so a click is matched by what it landed on rather than by
 * tagging each of them.
 */
function companyValues(company: CompanyDetails): Set<string> {
  const values = new Set<string>();
  const add = (v: string | undefined | null) => {
    if (v?.trim()) values.add(plainWords(v));
  };
  add(company.phone);
  add(phoneHref(company.phone));
  add(company.whatsapp);
  add(company.email);
  add(company.salesEmail);
  add(company.tourismEmail);
  for (const url of Object.values(company.socials)) add(url);
  for (const office of company.offices) {
    add(office.phone);
    add(office.email);
    for (const field of [
      office.shortName,
      office.name,
      office.address,
      office.hours,
    ]) {
      for (const text of Object.values(field)) add(text as string);
    }
  }
  return values;
}

/** Did a click land on a value from the company details? */
function showsCompanyValue(start: Element, values: Set<string>): boolean {
  for (const node of start.childNodes) {
    if (
      node.nodeType === Node.TEXT_NODE &&
      values.has(plainWords(node.textContent ?? ""))
    ) {
      return true;
    }
  }
  const href = start.closest("a[href]")?.getAttribute("href") ?? "";
  return values.has(plainWords(href.replace(/^(tel|mailto):/, "")));
}

/** Is nothing behind this element visible through its background? */
function isOpaque(el: Element): boolean {
  const color = getComputedStyle(el).backgroundColor;
  if (color === "transparent" || color.includes("/")) return false;
  // The header's drawers are 97% solid: what shows through is not what was clicked.
  const alpha = /^rgba\(.*,\s*([\d.]+)\)$/.exec(color);
  return alpha ? Number(alpha[1]) >= 0.9 : true;
}

/** A photo faded out, like a closed hero tile's or a carousel's next slide, is not on show. */
function isFadedOut(el: Element): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) {
    if (getComputedStyle(e).opacity === "0") return true;
  }
  return false;
}

/** Text marks on this element itself: its own text, or a labelled attribute. */
function marksOn(el: Element, withAttributes: boolean): string[] {
  const keys: string[] = [];
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      keys.push(...readMarks(node.textContent ?? ""));
    }
  }
  if (withAttributes) {
    for (const attr of ATTRIBUTES) {
      const value = el.getAttribute(attr);
      if (value) keys.push(...readMarks(value));
    }
  }
  return [...new Set(keys)];
}

/** The closest editable text under the pointer. */
function textTarget(start: Element): { el: Element; keys: string[] } | null {
  let el: Element | null = start;
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    const keys = marksOn(
      el,
      i === 0 || el.matches(CONTROL) || el.hasAttribute("data-site-text"),
    );
    if (keys.length > 0) return { el, keys };
  }
  return null;
}

/**
 * A button or link whose text sits an element down. Only after the photos: a
 * link stretched over a whole card would otherwise hide the card's picture.
 */
function controlLabel(start: Element): { el: Element; keys: string[] } | null {
  const el = start.closest(CONTROL);
  // Never a whole section: this runs on every pointer move.
  const held = el?.textContent ?? "";
  if (!el || held.length > LABEL_TEXT_LIMIT) return null;
  // A card holding a record's words beside its button is not that button's label.
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.textContent ?? "";
    if (/\p{L}/u.test(text) && readMarks(text).length === 0) return null;
  }
  const keys = readMarks(held);
  return keys.length > 0 && keys.length <= 3 ? { el, keys } : null;
}

function inSection(el: Element | null) {
  const wrap = el?.closest<HTMLElement>("[data-site-section]") ?? null;
  return {
    section: wrap?.dataset.siteSection ?? null,
    sectionLabel: wrap?.dataset.siteSectionLabel ?? null,
  };
}

/** Sections are layout-free wrappers, which have no box of their own. */
function boxOf(el: Element): DOMRect {
  if (getComputedStyle(el).display === "contents") {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  }
  return el.getBoundingClientRect();
}

/** Every text node a visitor can read. */
function eachPageText(visit: (node: Text) => void) {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if ((n.parentElement as Element | null)?.closest(NOT_PAGE_TEXT)) continue;
    visit(n as Text);
  }
}

const clean = (s: string) => s.replace(/[⁠-⁤]/g, "").trim();

/** Everything marked on the page, or in one section of it. */
function collectTexts(section?: string): MarkedText[] {
  const root = section
    ? document.querySelector(`[data-site-section="${CSS.escape(section)}"]`)
    : document.body;
  const seen = new Map<string, MarkedText>();
  const note = (raw: string, head: boolean) => {
    for (const key of readMarks(raw)) {
      if (!seen.has(key)) seen.set(key, { key, text: clean(raw), head });
    }
  };
  eachPageText((node) => {
    if (root?.contains(node)) note(node.textContent ?? "", false);
  });
  root
    ?.querySelectorAll(ATTRIBUTES.map((a) => `[${a}]`).join(","))
    .forEach((el) => {
      if (el.closest(NOT_PAGE_TEXT)) return;
      for (const attr of ATTRIBUTES) {
        const value = el.getAttribute(attr);
        if (value) note(value, false);
      }
    });
  if (!section) {
    note(document.title, true);
    const description = document.querySelector<HTMLMetaElement>(
      'meta[name="description"]',
    );
    if (description) note(description.content, true);
  }
  return [...seen.values()];
}

/** The first element showing this key's text. */
function elementForKey(key: string): Element | null {
  const mark = markFor(key);
  let found: Element | null = null;
  eachPageText((node) => {
    if (!found && (node.textContent ?? "").includes(mark)) {
      found = node.parentElement;
    }
  });
  return found;
}

/**
 * Show a change at once, while its draft saves. Only where the page holds exactly
 * the old text: a string a component split, shortened or filled in waits for the
 * refresh that follows the save, instead of being written over wrongly.
 */
function patchText(key: string, prev: string, next: string) {
  if (/[{<]/.test(next) || /[{<]/.test(prev)) return;
  const mark = markFor(key);
  const swap = (value: string): string | null => {
    const at = value.indexOf(mark);
    if (at < 0) return null;
    const start = value.lastIndexOf(FENCE, at - 1) + 1;
    if (clean(value.slice(start, at)) !== prev.trim()) return null;
    return value.slice(0, start) + next + value.slice(at);
  };
  eachPageText((node) => {
    const value = swap(node.textContent ?? "");
    if (value !== null) node.textContent = value;
  });
  document
    .querySelectorAll(ATTRIBUTES.map((a) => `[${a}]`).join(","))
    .forEach((el) => {
      for (const attr of ATTRIBUTES) {
        const current = el.getAttribute(attr);
        const value = current ? swap(current) : null;
        if (value !== null) el.setAttribute(attr, value);
      }
    });
}

const subscribeNothing = () => () => {};

/**
 * The website editor's hands inside the preview frame. It adds nothing to the
 * page's own elements: it reads the invisible marks on the text under the pointer
 * (`lib/site-content/stega.ts`) and each photo's slot, draws its outlines in a
 * layer of its own, and tells the panel what was picked.
 *
 * Opened outside the editor, in a tab left in draft mode, it only says so: that
 * tab is showing work visitors cannot see.
 */
export function PreviewBridge() {
  const embedded = useSyncExternalStore(
    subscribeNothing,
    () => window.parent !== window,
    () => false,
  );
  return embedded ? <FrameBridge /> : <DraftNotice />;
}

function DraftNotice() {
  async function stop() {
    await fetch("/api/admin/company/website/edit-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: false }),
    }).catch(() => null);
    window.location.reload();
  }
  return (
    <div
      data-site-editor
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2147483000,
        display: "flex",
        gap: 12,
        alignItems: "center",
        padding: "8px 14px",
        borderRadius: 10,
        background: "#0b2e33",
        color: "#fff",
        font: "500 13px/1.3 system-ui, sans-serif",
        boxShadow: "0 8px 30px rgba(0,0,0,.25)",
        maxWidth: "calc(100vw - 32px)",
      }}
    >
      <span>You are seeing unpublished changes. Visitors do not.</span>
      <Link
        href="/admin/company/website"
        style={{ color: "#7fe3df", textDecoration: "underline" }}
      >
        Open editor
      </Link>
      <button
        type="button"
        onClick={stop}
        style={{
          color: "#fff",
          textDecoration: "underline",
          background: "none",
          border: 0,
          padding: 0,
          cursor: "pointer",
          font: "inherit",
        }}
      >
        Stop previewing
      </button>
    </div>
  );
}

function FrameBridge() {
  const router = useRouter();
  const company = useCompany();
  const locale = useLocale();
  const pathname = usePathname();
  const hoverBox = useRef<HTMLDivElement>(null);
  const hoverTag = useRef<HTMLDivElement>(null);
  const pickedBox = useRef<HTMLDivElement>(null);
  const mode = useRef<FrameMode>("edit");
  const picked = useRef<{ el: Element | null; key: string | null }>({
    el: null,
    key: null,
  });

  const companyWords = useMemo(() => companyValues(company), [company]);

  useEffect(() => {
    const real = window.fetch;
    window.fetch = (input, init) => {
      const asked = input instanceof Request ? input : null;
      const method = (init?.method ?? asked?.method ?? "GET").toUpperCase();
      const url = new URL(asked?.url ?? String(input), window.location.href);
      if (
        method === "GET" ||
        method === "HEAD" ||
        url.origin !== window.location.origin ||
        !url.pathname.startsWith("/api/") ||
        PREVIEW_MAY_SEND.test(url.pathname)
      ) {
        return real(input, init);
      }
      postTo(window.parent, { type: "blocked" });
      return Promise.resolve(
        new Response(
          JSON.stringify({
            ok: false,
            error: {
              code: "preview_only",
              message: "Nothing is sent from the preview.",
            },
          }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        ),
      );
    };
    return () => {
      window.fetch = real;
    };
  }, []);

  // Tell the panel where the frame is, after every navigation inside it.
  useEffect(() => {
    postTo(window.parent, {
      type: "ready",
      path: pathname,
      locale,
      title: clean(document.title),
    } satisfies FromFrame);
  }, [pathname, locale]);

  useEffect(() => {
    const paint = (box: HTMLDivElement | null, el: Element | null) => {
      if (!box) return;
      if (!el) {
        box.style.display = "none";
        return;
      }
      const r = boxOf(el);
      box.style.display = "block";
      box.style.left = `${r.left - 3}px`;
      box.style.top = `${r.top - 3}px`;
      box.style.width = `${r.width + 6}px`;
      box.style.height = `${r.height + 6}px`;
    };

    /** Photos at a point, top first, stopping at a card that hides what is below. */
    const imageAt = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) {
        if (el.closest(NOT_PAGE_TEXT)) continue;
        const slot = el.getAttribute("data-site-slot");
        if (slot) {
          if (isFadedOut(el)) continue;
          return { el, slot };
        }
        // A photo with no slot belongs to a record. Something that says where its
        // own rows are edited hides what is below too. A section's wrapper has no
        // box, so it never turns up in this list.
        if (
          el instanceof HTMLImageElement ||
          isOpaque(el) ||
          el.hasAttribute("data-site-edit-href")
        ) {
          return null;
        }
      }
      return null;
    };

    const find = (
      e: MouseEvent,
    ): { el: Element; selection: Selection } | null => {
      // What is really under the pointer: a draggable rail captures the pointer,
      // and its clicks then name the rail instead of the card in it.
      const target =
        document.elementFromPoint(e.clientX, e.clientY) ??
        (e.target as Element | null);
      if (!target || !target.closest || target.closest(NOT_PAGE_TEXT)) {
        return null;
      }
      const where = inSection(target);
      const image = imageAt(e.clientX, e.clientY);
      const photo = image
        ? {
            el: image.el,
            selection: {
              kind: "image",
              slot: image.slot,
              ...where,
            } as Selection,
          }
        : null;
      // A photo's alt text is not what a click on the photo means.
      if (photo && target === image?.el) return photo;
      const text = textTarget(target);
      if (text) {
        return {
          el: text.el,
          selection: { kind: "text", keys: text.keys, ...where },
        };
      }
      if (photo) return photo;
      if (showsCompanyValue(target, companyWords)) {
        return { el: target, selection: { kind: "company", ...where } };
      }
      const person = target.closest<HTMLElement>("[data-site-team]");
      if (person) {
        return {
          el: person,
          selection: {
            kind: "team",
            id: person.dataset.siteTeam ?? "",
            ...where,
          },
        };
      }
      const label = controlLabel(target);
      if (label) {
        return {
          el: label.el,
          selection: { kind: "text", keys: label.keys, ...where },
        };
      }
      const record = target.closest<HTMLElement>("[data-site-edit-href]");
      if (record) {
        return {
          el: record,
          selection: {
            kind: "record",
            label: record.dataset.siteEditLabel ?? "This part of the page",
            href: record.dataset.siteEditHref ?? "",
            ...where,
          },
        };
      }
      const section = target.closest("[data-site-section]");
      if (section) {
        return { el: section, selection: { kind: "section", ...where } };
      }
      return null;
    };

    const onMove = (e: MouseEvent) => {
      if (mode.current !== "edit") return;
      const hit = find(e);
      paint(hoverBox.current, hit?.el ?? null);
      const tag = hoverTag.current;
      if (tag) {
        const label = hit?.selection.sectionLabel;
        if (hit && label) {
          const r = boxOf(hit.el);
          tag.style.display = "block";
          tag.style.left = `${Math.max(0, r.left - 3)}px`;
          tag.style.top = `${Math.max(0, r.top - 24)}px`;
          tag.textContent = label;
        } else {
          tag.style.display = "none";
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      if (mode.current !== "edit") return;
      const target = e.target as Element | null;
      if (target?.closest?.("[data-site-editor]")) return;
      const hit = find(e);
      if (hit) {
        e.preventDefault();
        e.stopPropagation();
        picked.current = {
          el: hit.el,
          key: hit.selection.kind === "text" ? hit.selection.keys[0] : null,
        };
        postTo(window.parent, { type: "selected", selection: hit.selection });
        return;
      }
      // Whatever else is on the page, this click does not leave it.
      if (target?.closest?.("a[href]")) {
        e.preventDefault();
        e.stopPropagation();
      }
      // Say so, rather than leave a click looking like it did nothing.
      if (target?.closest?.("main,header,footer")) {
        picked.current = { el: null, key: null };
        postTo(window.parent, {
          type: "selected",
          selection: { kind: "other", ...inSection(target) },
        });
      }
    };

    const onSubmit = (e: Event) => {
      if (mode.current === "edit") e.preventDefault();
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) {
        return;
      }
      if (!isEditorMessage<ToFrame>(e.data)) return;
      const msg = e.data;
      switch (msg.type) {
        case "mode":
          mode.current = msg.mode;
          if (msg.mode === "browse") {
            paint(hoverBox.current, null);
            if (hoverTag.current) hoverTag.current.style.display = "none";
            picked.current = { el: null, key: null };
          }
          break;
        case "refresh":
          router.refresh();
          break;
        case "patch-text":
          patchText(msg.key, msg.prev, msg.next);
          break;
        case "clear":
          picked.current = { el: null, key: null };
          break;
        case "reveal": {
          const el = msg.key
            ? elementForKey(msg.key)
            : msg.section
              ? document.querySelector(
                  `[data-site-section="${CSS.escape(msg.section)}"]`,
                )
              : null;
          picked.current = { el, key: msg.key ?? null };
          const box =
            el && getComputedStyle(el).display === "contents"
              ? el.firstElementChild
              : el;
          // At once: the home page's smooth-scroll library swallows a smooth one.
          box?.scrollIntoView({ block: "center", behavior: "instant" });
          break;
        }
        case "collect":
          postTo(window.parent, {
            type: "texts",
            items: collectTexts(msg.section),
            section: msg.section,
          });
          break;
      }
    };

    // The selected outline follows its element through scrolling and refreshes.
    let raf = 0;
    const follow = () => {
      const now = picked.current;
      if (now.el && !now.el.isConnected) {
        now.el = now.key ? elementForKey(now.key) : null;
      }
      paint(pickedBox.current, now.el);
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);

    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener("message", onMessage);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener("message", onMessage);
    };
  }, [companyWords, router]);

  const layer = {
    position: "fixed",
    pointerEvents: "none",
    display: "none",
    borderRadius: 4,
    zIndex: 2147483000,
  } as const;

  return (
    <div data-site-editor>
      {/* Many photos sit under a scrim with pointer events off, unseen by a hit test. */}
      <style>{"img{pointer-events:auto!important}"}</style>
      <div
        ref={hoverBox}
        aria-hidden
        style={{
          ...layer,
          border: "1.5px dashed #0d8f91",
          background: "rgba(13,143,145,.06)",
        }}
      />
      <div
        ref={pickedBox}
        aria-hidden
        style={{
          ...layer,
          border: "2px solid #0d8f91",
          boxShadow: "0 0 0 3px rgba(13,143,145,.2)",
        }}
      />
      <div
        ref={hoverTag}
        aria-hidden
        style={{
          ...layer,
          padding: "2px 7px",
          background: "#0d8f91",
          color: "#fff",
          font: "600 11px/18px system-ui, sans-serif",
        }}
      />
    </div>
  );
}
