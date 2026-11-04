"use client";

import { useState } from "react";
import { Loader2, Undo2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type {
  DraftRow,
  OrphanRow,
  PublishRow,
} from "@/lib/services/site-content.service";
import { WEBSITE_API, call, useEditor, useLoad } from "./editor-context";

const when = (at: Date | string) =>
  new Date(at).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });

/** What is waiting to be published, and what has been. */
export function ChangesPanel({
  drafts,
  orphans,
}: {
  drafts: DraftRow[];
  orphans: OrphanRow[];
}) {
  const { reload } = useEditor();
  const [busy, setBusy] = useState(false);

  async function discard(key?: string) {
    if (
      !window.confirm(
        key
          ? "Forget this change? This cannot be undone."
          : "Forget every unpublished change? This cannot be undone.",
      )
    ) {
      return;
    }
    setBusy(true);
    const url = key
      ? `${WEBSITE_API}/drafts?key=${encodeURIComponent(key)}`
      : `${WEBSITE_API}/drafts`;
    const result = await call(url, { method: "DELETE" });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    reload();
  }

  return (
    <div className="grid gap-6">
      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Not published yet</h3>
          {drafts.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              disabled={busy}
              onClick={() => discard()}
            >
              Discard all
            </Button>
          )}
        </div>
        {drafts.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Nothing waiting. Visitors see what you see.
          </p>
        )}
        <div className="grid gap-1">
          {drafts.map((d) => (
            <div
              key={d.key}
              className="border-border flex items-start gap-2 rounded-md border px-2 py-1.5"
            >
              <div className="grid min-w-0 flex-1">
                <span className="truncate text-sm">{d.where || d.key}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {d.resets ? "Back to the original · " : ""}
                  {d.actorEmail ?? ""}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Discard ${d.where || d.key}`}
                disabled={busy}
                onClick={() => discard(d.key)}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </section>
      {orphans.length > 0 && <Orphans orphans={orphans} />}
      <History />
    </div>
  );
}

/**
 * Edits published before the site's text was reorganised. Visitors see the original
 * in their place; retype what is worth keeping in the text's new home.
 */
function Orphans({ orphans }: { orphans: OrphanRow[] }) {
  const { reload } = useEditor();
  const [busy, setBusy] = useState(false);

  async function remove(key: string) {
    setBusy(true);
    const result = await call(
      `${WEBSITE_API}/content?key=${encodeURIComponent(key)}`,
      { method: "DELETE" },
    );
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    reload();
  }

  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">
        Earlier edits that no longer apply
      </h3>
      <p className="text-muted-foreground text-xs">
        This text has moved, so visitors see the original here. Retype anything
        you want to keep, then clear these.
      </p>
      <div className="grid gap-1">
        {orphans.map((o) => (
          <div
            key={o.key}
            className="border-border flex items-start gap-2 rounded-md border px-2 py-1.5"
          >
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-sm break-words">{o.text || "(empty)"}</span>
              <span className="text-muted-foreground truncate text-xs">
                {o.where}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Clear ${o.where}`}
              disabled={busy}
              onClick={() => remove(o.key)}
            >
              <X className="size-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}

function History() {
  const { reload } = useEditor();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const { data } = useLoad<{
    items: PublishRow[];
    pages: number;
    total: number;
  }>(`${WEBSITE_API}/history?page=${page}`);

  async function undo(id: string) {
    if (
      !window.confirm("Put this back as it was before? This goes live at once.")
    ) {
      return;
    }
    setBusy(true);
    const result = await call(
      `${WEBSITE_API}/history/${encodeURIComponent(id)}/restore`,
      { method: "POST" },
    );
    setBusy(false);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    toast.success("Undone. Visitors see the earlier version.");
    setPage(1);
    reload();
  }

  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">Published</h3>
      {!data && (
        <Loader2 className="text-muted-foreground size-5 animate-spin" />
      )}
      {data?.items.length === 0 && (
        <p className="text-muted-foreground text-sm">Nothing published yet.</p>
      )}
      <div className="grid gap-1">
        {data?.items.map((row) => (
          <div
            key={row.id}
            className="border-border grid gap-1 rounded-md border px-2 py-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium">{when(row.at)}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1"
                disabled={busy}
                onClick={() => undo(row.id)}
              >
                <Undo2 className="size-3.5" aria-hidden />
                Undo
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {row.count === 1 ? "1 change" : `${row.count} changes`}
              {row.actorEmail ? ` by ${row.actorEmail}` : ""}
            </p>
            <p className="text-muted-foreground truncate text-xs">
              {row.wheres.filter(Boolean).join(" · ")}
            </p>
          </div>
        ))}
      </div>
      {data && data.pages > 1 && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Newer
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= data.pages}
            onClick={() => setPage(page + 1)}
          >
            Older
          </Button>
        </div>
      )}
    </section>
  );
}
