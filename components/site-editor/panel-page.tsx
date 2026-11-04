"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import type { ResolvedSection, SitePage } from "@/lib/site-content/pages";
import {
  WEBSITE_API,
  useDraftSave,
  useEditor,
  useLoad,
} from "./editor-context";
import { ComponentEditor } from "./panel-selected";
import { FieldError, SitePathOptions } from "./fields";

/** Everything about the page in the preview: its sections, title and all its text. */
export function PagePanel({ page }: { page: SitePage | undefined }) {
  const { post, select, texts, revision } = useEditor();
  const [filter, setFilter] = useState("");
  const { data } = useLoad<{ sections: ResolvedSection[] }>(
    page?.sections
      ? `${WEBSITE_API}/sections?page=${encodeURIComponent(page.id)}`
      : null,
  );

  useEffect(() => {
    post({ type: "collect" });
  }, [post]);

  const needle = filter.trim().toLowerCase();
  const onPage = texts.filter(
    (t) => !t.head && (!needle || t.text.toLowerCase().includes(needle)),
  );
  const head = texts.filter((t) => t.head);

  return (
    <div className="grid gap-6">
      <SitePathOptions id="site-paths" />
      {page?.records && (
        <div className="grid gap-2">
          <p className="text-sm">
            {`The ${page.records.label.toLowerCase()} on this page have their own page in the admin.`}
          </p>
          <Button asChild size="sm" variant="outline" className="w-fit gap-1.5">
            <Link href={page.records.href} target="_blank">
              <ExternalLink className="size-4" aria-hidden />
              {`Open ${page.records.label}`}
            </Link>
          </Button>
        </div>
      )}

      {page?.sections && data && (
        <SectionList
          key={`${page.id}-${revision}`}
          pageId={page.id}
          sections={data.sections}
        />
      )}

      {head.length > 0 && (
        <section className="grid gap-3">
          <h3 className="text-sm font-semibold">
            Browser tab and search results
          </h3>
          <div className="grid gap-4">
            {head.map((t) => (
              <ComponentEditor key={t.key} entryKey={t.key} only />
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-2">
        <h3 className="text-sm font-semibold">All text on this page</h3>
        <Input
          value={filter}
          placeholder="Filter"
          aria-label="Filter the text on this page"
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="grid gap-0.5">
          {onPage.map((t) => (
            <button
              key={t.key}
              type="button"
              className="hover:bg-accent truncate rounded px-2 py-1.5 text-left text-sm"
              onClick={() => {
                post({ type: "reveal", key: t.key });
                select({
                  kind: "text",
                  keys: [t.key],
                  section: null,
                  sectionLabel: null,
                });
              }}
            >
              {t.text || t.key}
            </button>
          ))}
          {onPage.length === 0 && (
            <p className="text-muted-foreground px-2 py-1.5 text-sm">
              Nothing here.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function SectionList({
  pageId,
  sections: initial,
}: {
  pageId: string;
  sections: ResolvedSection[];
}) {
  const { post } = useEditor();
  const { save, error } = useDraftSave(`${WEBSITE_API}/sections`);
  const [sections, setSections] = useState(initial);

  function commit(next: ResolvedSection[]) {
    setSections(next);
    save({
      page: pageId,
      sections: next
        .filter((s) => !s.locked)
        .map((s) => ({ id: s.id, visible: s.visible })),
    });
  }

  function move(at: number, by: -1 | 1) {
    let to = at + by;
    while (sections[to]?.locked) to += by;
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    [next[at], next[to]] = [next[to], next[at]];
    commit(next);
  }

  return (
    <section className="grid gap-2">
      <h3 className="text-sm font-semibold">Sections</h3>
      <div className="grid gap-1">
        {sections.map((s, i) => (
          <div
            key={s.id}
            className="border-border flex items-center gap-2 rounded-md border px-2 py-1.5"
          >
            <button
              type="button"
              className={cn(
                "hover:text-primary min-w-0 flex-1 truncate text-left text-sm",
                !s.visible && "text-muted-foreground line-through",
              )}
              disabled={!s.visible}
              onClick={() =>
                post({ type: "reveal", section: `${pageId}/${s.id}` })
              }
            >
              {s.label}
            </button>
            {!s.locked && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${s.label} up`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${s.label} down`}
                  disabled={i === sections.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="size-3.5" />
                </Button>
                <Switch
                  aria-label={`Show ${s.label}`}
                  checked={s.visible}
                  onCheckedChange={(visible) =>
                    commit(
                      sections.map((row) =>
                        row.id === s.id ? { ...row, visible } : row,
                      ),
                    )
                  }
                />
              </>
            )}
          </div>
        ))}
      </div>
      <FieldError message={error} />
    </section>
  );
}
