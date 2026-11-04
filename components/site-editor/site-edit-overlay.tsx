"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, ListChecks, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { FormPanel } from "@/components/admin/ui/form-panel";
import { Segmented } from "@/components/admin/ui/segmented";
import { SiteImageForm } from "@/components/admin/website/site-image-form";
import { SiteListForm } from "@/components/admin/website/site-list-form";
import { SiteTextForm } from "@/components/admin/website/site-text-form";
import { Button } from "@/components/ui/button";
import { readMarks } from "@/lib/site-content/stega";
import type { ContentEntry } from "@/lib/site-content/fields";

/** A photo slot as it stands now, for matching what was clicked. */
export type OverlayImage = {
  slot: string;
  label: string;
  src: string;
  original: string;
};

type Picked =
  | { kind: "text"; keys: string[] }
  | { kind: "image"; images: OverlayImage[] }
  | { kind: "record"; label: string; href: string }
  | { kind: "all"; keys: { key: string; text: string }[] };

const ATTRIBUTES = ["placeholder", "aria-label", "alt", "title"] as const;

const PANEL_WIDTH = "max-w-[min(38rem,94vw)]";

/** The site's own address for an image, however the browser was given it. */
function imageAddress(raw: string): string {
  try {
    const url = new URL(raw, window.location.origin);
    if (url.pathname === "/_next/image") {
      return url.searchParams.get("url") ?? "";
    }
    return url.origin === window.location.origin
      ? url.pathname + url.search
      : url.href;
  } catch {
    return raw;
  }
}

function backgroundOf(el: Element): string | null {
  const bg = getComputedStyle(el).backgroundImage;
  const m = bg.match(/url\(["']?(.+?)["']?\)/);
  return m ? m[1] : null;
}

/** Is nothing behind this element visible through its background? */
function isOpaque(el: Element): boolean {
  const color = getComputedStyle(el).backgroundColor;
  return (
    color !== "transparent" && !color.startsWith("rgba") && !color.includes("/")
  );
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

/** What can carry a label of its own, in its text or an attribute. */
const CONTROL =
  "a,button,input,textarea,select,label,summary,[role=button],[role=tab],[role=menuitem]";

/** Longer than any button's label with its marks: a container, not a label. */
const LABEL_TEXT_LIMIT = 2000;

/**
 * Text a visitor never reads. Next's data scripts hold the whole marked
 * catalogue in one string of hundreds of KB, which once froze "All text here".
 */
const NOT_PAGE_TEXT = "script,style,noscript,template,[data-site-editor]";

/** The closest editable text under the pointer. */
function textTarget(start: Element): { el: Element; keys: string[] } | null {
  let el: Element | null = start;
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    const keys = marksOn(el, i === 0 || el.matches(CONTROL));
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
  const keys = readMarks(held);
  return keys.length > 0 && keys.length <= 3 ? { el, keys } : null;
}

/**
 * Click any text or photo on the live page to change it.
 *
 * Mounted only for a super admin in edit mode. It adds nothing to the page's own
 * elements: it reads the invisible marks on the text under the pointer
 * (`lib/site-content/stega.ts`) and matches photos by address, and draws its
 * outline in a layer of its own.
 */
export function SiteEditOverlay({ images }: { images: OverlayImage[] }) {
  const locale = useLocale();
  const [mode, setMode] = useState<"edit" | "browse">("edit");
  const [picked, setPicked] = useState<Picked | null>(null);
  const outline = useRef<HTMLDivElement>(null);

  const bySrc = useMemo(() => {
    const map = new Map<string, OverlayImage[]>();
    for (const img of images) {
      map.set(img.src, [...(map.get(img.src) ?? []), img]);
    }
    return map;
  }, [images]);

  useEffect(() => {
    if (mode !== "edit" || picked) {
      if (outline.current) outline.current.style.display = "none";
      return;
    }

    const imageAt = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) {
        const raw =
          el instanceof HTMLImageElement
            ? el.currentSrc || el.src
            : backgroundOf(el);
        const hits = raw ? bySrc.get(imageAddress(raw)) : undefined;
        if (hits) return { el, hits };
        // A card piled on another hides the picture beneath it.
        if (isOpaque(el)) return null;
      }
      return null;
    };

    const find = (e: MouseEvent): { el: Element; pick: Picked } | null => {
      const target = e.target as Element | null;
      if (!target || target.closest("[data-site-editor]")) return null;
      const image = imageAt(e.clientX, e.clientY);
      const photo: { el: Element; pick: Picked } | null = image
        ? { el: image.el, pick: { kind: "image", images: image.hits } }
        : null;
      // A photo's alt text is not what a click on the photo means.
      if (photo && target === image?.el) return photo;
      const text = textTarget(target);
      if (text) {
        return { el: text.el, pick: { kind: "text", keys: text.keys } };
      }
      if (photo) return photo;
      const label = controlLabel(target);
      if (label) {
        return { el: label.el, pick: { kind: "text", keys: label.keys } };
      }
      const record = target.closest<HTMLElement>("[data-site-edit-href]");
      if (record) {
        return {
          el: record,
          pick: {
            kind: "record",
            label: record.dataset.siteEditLabel ?? "this section",
            href: record.dataset.siteEditHref ?? "",
          },
        };
      }
      return null;
    };

    const onMove = (e: MouseEvent) => {
      const box = outline.current;
      if (!box) return;
      const hit = find(e);
      if (!hit) {
        box.style.display = "none";
        return;
      }
      const r = hit.el.getBoundingClientRect();
      box.style.display = "block";
      box.style.left = `${r.left - 3}px`;
      box.style.top = `${r.top - 3}px`;
      box.style.width = `${r.width + 6}px`;
      box.style.height = `${r.height + 6}px`;
    };

    const onClick = (e: MouseEvent) => {
      const hit = find(e);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      setPicked(hit.pick);
    };

    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("mousemove", onMove, true);
      document.removeEventListener("click", onClick, true);
    };
  }, [mode, picked, bySrc]);

  /** Everything marked on this page, including what a click cannot reach. */
  function listAll() {
    const seen = new Map<string, string>();
    const clean = (s: string) => s.replace(/[⁠-⁤]/g, "").trim();
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent ?? "";
      if ((n.parentElement as Element | null)?.closest(NOT_PAGE_TEXT)) {
        continue;
      }
      for (const key of readMarks(text)) {
        if (!seen.has(key)) seen.set(key, clean(text));
      }
    }
    document
      .querySelectorAll(ATTRIBUTES.map((a) => `[${a}]`).join(","))
      .forEach((el) => {
        for (const attr of ATTRIBUTES) {
          const value = el.getAttribute(attr);
          if (!value) continue;
          for (const key of readMarks(value)) {
            if (!seen.has(key)) seen.set(key, clean(value));
          }
        }
      });
    setPicked({
      kind: "all",
      keys: [...seen].map(([key, text]) => ({ key, text })),
    });
  }

  async function exit() {
    const res = await fetch("/api/admin/company/website/edit-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: false }),
    }).catch(() => null);
    if (!res?.ok) {
      toast.error("Could not leave edit mode. Try again.");
      return;
    }
    window.location.assign("/admin/company/website/text");
  }

  return (
    <div data-site-editor className="admin-root">
      {/* Many photos sit under a scrim with pointer events off, unseen by a hit test. */}
      {mode === "edit" ? (
        <style>{"img{pointer-events:auto!important}"}</style>
      ) : null}
      <div
        ref={outline}
        aria-hidden
        style={{ display: "none" }}
        className="border-primary bg-primary/5 pointer-events-none fixed z-[60] rounded-sm border-2"
      />

      <div
        hidden={picked !== null}
        className="bg-background fixed bottom-4 left-1/2 z-[40] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-2 rounded-lg border px-3 py-2 shadow-xl"
      >
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as "edit" | "browse")}
          label="What clicks do"
          options={[
            { value: "edit", label: "Edit" },
            { value: "browse", label: "Browse" },
          ]}
        />
        <span className="text-muted-foreground hidden text-xs sm:inline">
          {mode === "edit"
            ? "Click any text or photo to change it."
            : "Links work normally. Switch back to edit."}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={listAll}
        >
          <ListChecks className="size-4" aria-hidden />
          All text here
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5"
          onClick={exit}
        >
          <X className="size-4" aria-hidden />
          Done
        </Button>
      </div>

      <FormPanel
        open={picked !== null}
        onOpenChange={(open) => {
          if (!open) setPicked(null);
        }}
        width={PANEL_WIDTH}
        title={
          picked?.kind === "image"
            ? "Replace photo"
            : picked?.kind === "all"
              ? "All text on this page"
              : picked?.kind === "record"
                ? "Edited elsewhere"
                : "Edit text"
        }
      >
        <div className="admin-root">
          {picked?.kind === "text" &&
            picked.keys.map((key) => (
              <EntryEditor key={key} entryKey={key} locale={locale} />
            ))}
          {picked?.kind === "image" && picked.images.length > 1 && (
            <p className="text-muted-foreground pb-3 text-sm">
              {`This picture is used in ${picked.images.length} places. Each one changes on its own.`}
            </p>
          )}
          {picked?.kind === "image" &&
            picked.images.map((img) => (
              <div key={img.slot} className="space-y-2">
                <p className="text-sm font-medium">{img.label}</p>
                <SiteImageForm
                  slot={img.slot}
                  current={img.src}
                  original={img.original}
                />
              </div>
            ))}
          {picked?.kind === "record" && (
            <div className="space-y-3 pb-4">
              <p className="text-sm">
                {`${picked.label} comes from its own list in the admin.`}
              </p>
              <Button asChild size="sm" className="gap-1.5">
                <Link href={picked.href} target="_blank">
                  <ExternalLink className="size-4" aria-hidden />
                  Open it
                </Link>
              </Button>
            </div>
          )}
          {picked?.kind === "all" && (
            <div className="grid gap-1 pb-4">
              {picked.keys.map(({ key, text }) => (
                <button
                  key={key}
                  type="button"
                  className="hover:bg-accent rounded px-2 py-1.5 text-left text-sm"
                  onClick={() => setPicked({ kind: "text", keys: [key] })}
                >
                  {text || key}
                </button>
              ))}
            </div>
          )}
        </div>
      </FormPanel>
    </div>
  );
}

/** Load one entry and open the matching form. */
function EntryEditor({
  entryKey,
  locale,
}: {
  entryKey: string;
  locale: string;
}) {
  const [entry, setEntry] = useState<ContentEntry | null>(null);
  const [missing, setMissing] = useState(false);
  const [asList, setAsList] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(
      `/api/admin/company/website/content?key=${encodeURIComponent(entryKey)}`,
    )
      .then((r) => r.json())
      .then((json) => {
        if (!live) return;
        if (json?.ok) setEntry(json.data.entry);
        else setMissing(true);
      })
      .catch(() => live && setMissing(true));
    return () => {
      live = false;
    };
  }, [entryKey]);

  if (missing) {
    return (
      <p className="text-muted-foreground pb-4 text-sm">
        This text cannot be edited here.
      </p>
    );
  }
  if (!entry) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  if (entry.kind === "list") {
    return <SiteListForm listKey={entry.key} initialLocale={locale} />;
  }
  if (asList && entry.listKey) {
    return <SiteListForm listKey={entry.listKey} initialLocale={locale} />;
  }
  return (
    <SiteTextForm
      entry={entry}
      initialLocale={locale}
      onEditList={entry.listKey ? () => setAsList(true) : undefined}
    />
  );
}
