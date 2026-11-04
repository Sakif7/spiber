"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { SitePage } from "@/lib/site-content/pages";
import type { EditorPage } from "@/lib/services/site-pages.service";
import { WEBSITE_API, useLoad } from "./editor-context";

/** Every public page, by area. A page that needs a record says when none exists. */
export function PagePicker({
  current,
  path,
  onPick,
}: {
  current: SitePage | undefined;
  path: string;
  onPick: (path: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data } = useLoad<{ pages: EditorPage[] }>(
    open ? `${WEBSITE_API}/pages` : null,
  );

  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const map = new Map<string, EditorPage[]>();
    for (const page of data?.pages ?? []) {
      const hay = `${page.label} ${page.group} ${page.path}`.toLowerCase();
      if (needle && !hay.includes(needle)) continue;
      map.set(page.group, [...(map.get(page.group) ?? []), page]);
    }
    return [...map.entries()];
  }, [data, query]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="max-w-64 min-w-40 justify-between gap-2"
        >
          <span className="truncate">{current ? current.label : path}</span>
          <ChevronDown className="size-4 shrink-0" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[22rem] p-0">
        <div className="border-border border-b p-2">
          <Input
            autoFocus
            value={query}
            placeholder="Find a page"
            aria-label="Find a page"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-1">
          {!data && (
            <p className="text-muted-foreground p-2 text-sm">Loading pages…</p>
          )}
          {data && groups.length === 0 && (
            <p className="text-muted-foreground p-2 text-sm">No such page.</p>
          )}
          {groups.map(([group, pages]) => (
            <div key={group} className="pb-1">
              <p className="text-muted-foreground px-2 pt-2 pb-1 text-xs font-medium">
                {group}
              </p>
              {pages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  disabled={!page.href}
                  title={
                    page.href
                      ? undefined
                      : "Nothing to show yet: this page needs a record that does not exist."
                  }
                  className="hover:bg-accent flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => {
                    if (!page.href) return;
                    onPick(page.href);
                    setOpen(false);
                  }}
                >
                  <span className="truncate">{page.label}</span>
                  {page.signedIn && (
                    <Lock
                      className="text-muted-foreground size-3.5 shrink-0"
                      aria-label="Your own account"
                    />
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
