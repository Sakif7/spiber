"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Segmented } from "@/components/admin/ui/segmented";
import { Button } from "@/components/ui/button";
import { routing, type Locale } from "@/i18n/routing";
import { localePath } from "@/lib/i18n/intl-locale";
import { pageForPath } from "@/lib/site-content/pages";
import type { DraftRow, OrphanRow } from "@/lib/services/site-content.service";
import { EditorProvider, WEBSITE_API, call } from "./editor-context";
import { ChangesPanel } from "./panel-changes";
import { PagePanel } from "./panel-page";
import { PagePicker } from "./page-picker";
import { SelectedPanel } from "./panel-selected";
import { SitePanel } from "./panel-site";
import {
  isEditorMessage,
  postTo,
  type FrameMode,
  type FromFrame,
  type MarkedText,
  type Selection,
  type ToFrame,
} from "./protocol";

const DEVICES = {
  desktop: { label: "Desktop", width: 1366 },
  tablet: { label: "Tablet", width: 820 },
  phone: { label: "Phone", width: 390 },
} as const;
type Device = keyof typeof DEVICES;

type Tab = "selected" | "page" | "site" | "changes";

const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  bn: "বাংলা",
  ja: "日本語",
};

/** The site's own language cookie, so a bare path stays in the language asked for. */
function setLocaleCookie(locale: Locale) {
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * The website editor: the real site on the left, in a frame that shows drafts,
 * and the controls for whatever was clicked in it on the right. Everything typed
 * saves as a draft; visitors see nothing until Publish.
 */
export function WebsiteEditor({ initialPath }: { initialPath: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [path, setPath] = useState(initialPath);
  const [locale, setLocale] = useState<Locale>(routing.defaultLocale);
  const [device, setDevice] = useState<Device>("desktop");
  const [mode, setMode] = useState<FrameMode>("edit");
  const [tab, setTab] = useState<Tab>("selected");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [texts, setTexts] = useState<MarkedText[]>([]);
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [orphans, setOrphans] = useState<OrphanRow[]>([]);
  const [revision, setRevision] = useState(0);
  const [saving, setSaving] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [room, setRoom] = useState({ width: 0, height: 0 });
  const modeNow = useRef<FrameMode>("edit");
  // What the frame's messages compare against, without re-subscribing to them.
  const pathNow = useRef(initialPath);
  const selectionNow = useRef<Selection | null>(null);

  const post = useCallback((message: ToFrame) => {
    const target = frame.current?.contentWindow;
    if (target) postTo(target, message);
  }, []);

  const loadDrafts = useCallback(async () => {
    const result = await call<{ drafts: DraftRow[]; orphans: OrphanRow[] }>(
      `${WEBSITE_API}/drafts`,
    );
    if (result.ok) {
      setDrafts(result.data.drafts);
      setOrphans(result.data.orphans);
    }
  }, []);

  const changed = useCallback(() => {
    void loadDrafts();
    post({ type: "refresh" });
  }, [loadDrafts, post]);

  const reload = useCallback(() => {
    setRevision((r) => r + 1);
    changed();
  }, [changed]);

  const noteSaving = useCallback((delta: 1 | -1) => {
    setSaving((n) => n + delta);
  }, []);

  const choose = useCallback((next: Selection | null) => {
    selectionNow.current = next;
    setSelection(next);
  }, []);

  const select = useCallback(
    (next: Selection | null) => {
      choose(next);
      if (next) setTab("selected");
    },
    [choose],
  );

  /** Go to a page or language: the only times the frame's address is set. */
  const open = useCallback(
    (nextPath: string, nextLocale: Locale) => {
      setLocaleCookie(nextLocale);
      if (nextPath !== pathNow.current) choose(null);
      pathNow.current = nextPath;
      setPath(nextPath);
      setLocale(nextLocale);
      setSrc(localePath(nextLocale, nextPath));
    },
    [choose],
  );

  // Draft mode is a cookie only a route can set; the frame waits for it.
  useEffect(() => {
    let live = true;
    void call(`${WEBSITE_API}/edit-mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: true }),
    }).then((result) => {
      if (!live) return;
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      open(initialPath, routing.defaultLocale);
      void loadDrafts();
    });
    return () => {
      live = false;
    };
  }, [initialPath, loadDrafts, open]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (
        e.origin !== window.location.origin ||
        e.source !== frame.current?.contentWindow ||
        !isEditorMessage<FromFrame>(e.data)
      ) {
        return;
      }
      const msg = e.data;
      if (msg.type === "ready") {
        if (msg.path !== pathNow.current) choose(null);
        pathNow.current = msg.path;
        setPath(msg.path);
        post({ type: "mode", mode: modeNow.current });
        post({ type: "collect" });
        // The same page in another language: keep what was selected in view.
        const held = selectionNow.current;
        if (held?.kind === "text") post({ type: "reveal", key: held.keys[0] });
      } else if (msg.type === "blocked") {
        toast.info("Nothing was sent: the preview only shows the page.");
      } else if (msg.type === "selected") {
        select(msg.selection);
      } else if (msg.type === "texts" && !msg.section) {
        setTexts(msg.items);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [choose, post, select]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setRoom({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // True device width, scaled to fit: narrowing the frame instead would show
  // visitors' tablet layout on a desktop preview.
  const frameWidth =
    device === "desktop"
      ? Math.max(DEVICES.desktop.width, room.width)
      : DEVICES[device].width;
  const scale = room.width > 0 ? Math.min(1, room.width / frameWidth) : 1;

  function changeMode(next: FrameMode) {
    modeNow.current = next;
    setMode(next);
    if (next === "browse") choose(null);
    post({ type: "mode", mode: next });
  }

  async function exit() {
    await call(`${WEBSITE_API}/edit-mode`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: false }),
    });
    setLocaleCookie(routing.defaultLocale);
    window.location.assign("/admin/company");
  }

  async function publish() {
    const n = drafts.length;
    if (
      !window.confirm(
        `Publish ${n} ${n === 1 ? "change" : "changes"}? Visitors will see ${n === 1 ? "it" : "them"} right away.`,
      )
    ) {
      return;
    }
    setPublishing(true);
    const result = await call<{ published: number; failed: number }>(
      `${WEBSITE_API}/publish`,
      { method: "POST" },
    );
    setPublishing(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    if (result.data.failed > 0) {
      toast.error(
        `${result.data.failed} could not be published and stayed as drafts. The rest are live.`,
      );
    } else {
      toast.success("Published. Visitors see it now.");
    }
    reload();
  }

  const context = useMemo(
    () => ({
      locale,
      post,
      changed,
      reload,
      revision,
      noteSaving,
      select,
      texts,
    }),
    [locale, post, changed, reload, revision, noteSaving, select, texts],
  );

  const page = pageForPath(path);

  return (
    <EditorProvider value={context}>
      <div className="flex h-[100dvh] flex-col overflow-hidden">
        <header className="border-border flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={exit}
          >
            <ArrowLeft className="size-4" aria-hidden />
            Admin
          </Button>
          <PagePicker
            current={page}
            path={path}
            onPick={(next) => open(next, locale)}
          />
          <Segmented
            value={locale}
            onChange={(next) => open(path, next)}
            label="Language of the preview"
            options={routing.locales.map((l) => ({
              value: l,
              label: LOCALE_LABEL[l],
            }))}
          />
          <Segmented
            value={device}
            onChange={setDevice}
            label="Size of the preview"
            options={(Object.keys(DEVICES) as Device[]).map((d) => ({
              value: d,
              label: DEVICES[d].label,
            }))}
          />
          <Segmented
            value={mode}
            onChange={changeMode}
            label="What clicks do in the preview"
            options={[
              { value: "edit", label: "Edit" },
              { value: "browse", label: "Browse" },
            ]}
          />
          <div className="ml-auto flex items-center gap-3">
            <span
              role="status"
              className="text-muted-foreground flex items-center gap-1.5 text-xs"
            >
              {saving > 0 && (
                <>
                  <Loader2 className="size-3.5 animate-spin" aria-hidden />
                  Saving
                </>
              )}
              {saving === 0 && drafts.length > 0 && (
                <>
                  <Check className="size-3.5" aria-hidden />
                  Draft saved
                </>
              )}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTab("changes")}
            >
              {drafts.length === 1 ? "1 change" : `${drafts.length} changes`}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={drafts.length === 0 || publishing || saving > 0}
              onClick={publish}
            >
              {publishing && (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              )}
              Publish
            </Button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div
            ref={stage}
            className="bg-muted relative min-h-[40vh] min-w-0 flex-1 overflow-hidden"
          >
            {src && room.width > 0 && (
              <iframe
                ref={frame}
                src={src}
                title="Preview of the website"
                className="bg-background absolute top-0 border-0"
                style={{
                  width: frameWidth,
                  height: room.height / scale,
                  left: Math.max(0, (room.width - frameWidth * scale) / 2),
                  transform: scale < 1 ? `scale(${scale})` : undefined,
                  transformOrigin: "top left",
                }}
              />
            )}
          </div>

          <aside className="border-border flex min-h-0 w-full shrink-0 flex-col border-t lg:h-full lg:w-[420px] lg:border-t-0 lg:border-l">
            <div className="border-border border-b p-2">
              <Segmented
                value={tab}
                onChange={setTab}
                label="Controls"
                options={[
                  { value: "selected", label: "Selected" },
                  { value: "page", label: "This page" },
                  { value: "site", label: "Site" },
                  { value: "changes", label: "Changes" },
                ]}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {tab === "selected" && (
                <SelectedPanel
                  selection={selection}
                  pageId={page?.id}
                  records={page?.records}
                />
              )}
              {tab === "page" && <PagePanel page={page} />}
              {tab === "site" && <SitePanel />}
              {tab === "changes" && (
                <ChangesPanel drafts={drafts} orphans={orphans} />
              )}
            </div>
          </aside>
        </div>
      </div>
    </EditorProvider>
  );
}
