"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Building2,
  Image as ImageIcon,
  Loader2,
  Menu,
  PanelBottom,
  Search,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ContentEntry } from "@/lib/site-content/fields";
import { FOOTER_LISTS, HEADER_LISTS } from "@/lib/site-content/menus";
import type { PhotoView } from "@/lib/services/site-content.service";
import { CompanyEditor } from "./company-editor";
import { WEBSITE_API, useEditor, useLoad } from "./editor-context";
import { PhotoField, SitePathOptions } from "./fields";
import { ListEditor } from "./list-editor";
import { TeamEditor } from "./team-editor";

type View = "find" | "photos" | "company" | "team" | "header" | "footer";

const VIEWS: { id: View; label: string; note: string; icon: typeof Search }[] =
  [
    {
      id: "find",
      label: "Find any text",
      note: "Search every page, in every language",
      icon: Search,
    },
    {
      id: "header",
      label: "Header menu",
      note: "The main menu and what opens from it",
      icon: Menu,
    },
    {
      id: "footer",
      label: "Footer",
      note: "Link columns and the small print",
      icon: PanelBottom,
    },
    {
      id: "photos",
      label: "All photos",
      note: "Every named photo on the site",
      icon: ImageIcon,
    },
    {
      id: "company",
      label: "Company details",
      note: "Phones, emails, offices, social links",
      icon: Building2,
    },
    {
      id: "team",
      label: "Managing body",
      note: "People, photos and who shows where",
      icon: UsersRound,
    },
  ];

/** What belongs to the whole site rather than one page. */
export function SitePanel() {
  const [view, setView] = useState<View | null>(null);
  if (!view) {
    return (
      <div className="grid gap-1">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            className="hover:bg-accent flex items-start gap-3 rounded-md p-2 text-left"
            onClick={() => setView(v.id)}
          >
            <v.icon
              className="text-muted-foreground mt-0.5 size-4 shrink-0"
              aria-hidden
            />
            <span className="grid">
              <span className="text-sm font-medium">{v.label}</span>
              <span className="text-muted-foreground text-xs">{v.note}</span>
            </span>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      <SitePathOptions id="site-paths" />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-fit gap-1.5"
        onClick={() => setView(null)}
      >
        <ArrowLeft className="size-4" aria-hidden />
        Site
      </Button>
      {view === "find" && <FindText />}
      {view === "photos" && <AllPhotos />}
      {view === "company" && <CompanyEditor />}
      {view === "team" && <TeamEditor />}
      {view === "header" && <Lists keys={HEADER_LISTS} />}
      {view === "footer" && <Lists keys={FOOTER_LISTS} />}
    </div>
  );
}

function Lists({ keys }: { keys: readonly { key: string; title: string }[] }) {
  return (
    <div className="grid gap-6">
      {keys.map(({ key, title }) => (
        <ListEditor key={key} listKey={key} title={title} />
      ))}
    </div>
  );
}

/** Search every text; picking one opens it, even if this page does not show it. */
function FindText() {
  const { select, post } = useEditor();
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const { data, loading } = useLoad<{ items: ContentEntry[]; total: number }>(
    searched
      ? `${WEBSITE_API}/content?q=${encodeURIComponent(searched)}`
      : null,
  );
  return (
    <div className="grid gap-2">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(query.trim());
        }}
      >
        <Input
          autoFocus
          value={query}
          placeholder="Words you can see on the site"
          aria-label="Find text"
          onChange={(e) => setQuery(e.target.value)}
        />
        <Button type="submit" size="sm" variant="outline">
          Find
        </Button>
      </form>
      {loading && (
        <Loader2 className="text-muted-foreground size-5 animate-spin" />
      )}
      {data && (
        <p className="text-muted-foreground text-xs">
          {data.total === 1 ? "1 result" : `${data.total} results`}
          {data.total > data.items.length
            ? `, first ${data.items.length} shown`
            : ""}
        </p>
      )}
      <div className="grid gap-0.5">
        {data?.items.map((entry) => (
          <button
            key={entry.key}
            type="button"
            className="hover:bg-accent grid rounded px-2 py-1.5 text-left"
            onClick={() => {
              post({ type: "reveal", key: entry.key });
              select({
                kind: "text",
                keys: [entry.key],
                section: null,
                sectionLabel: null,
              });
            }}
          >
            <span className="truncate text-sm">
              {entry.kind === "text"
                ? entry.values.en || entry.key
                : entry.where}
            </span>
            <span className="text-muted-foreground truncate text-xs">
              {entry.where}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function AllPhotos() {
  const { revision } = useEditor();
  const [filter, setFilter] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const { data } = useLoad<{ photos: PhotoView[] }>(`${WEBSITE_API}/photos`);
  if (!data) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  const needle = filter.trim().toLowerCase();
  const photos = data.photos.filter(
    (p) => !needle || `${p.group} ${p.label}`.toLowerCase().includes(needle),
  );
  return (
    <div className="grid gap-2">
      <Input
        value={filter}
        placeholder="Filter by page or name"
        aria-label="Filter photos"
        onChange={(e) => setFilter(e.target.value)}
      />
      <div className="grid gap-1">
        {photos.map((p) => (
          <div key={p.slot} className="border-border rounded-md border">
            <button
              type="button"
              aria-expanded={open === p.slot}
              className="hover:bg-accent flex w-full items-center gap-3 rounded-md p-1.5 text-left"
              onClick={() => setOpen(open === p.slot ? null : p.slot)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a small thumbnail of any uploaded address */}
              <img
                src={p.src}
                alt=""
                className="bg-muted size-10 shrink-0 rounded object-cover"
              />
              <span className="grid min-w-0">
                <span className="truncate text-sm">{p.label}</span>
                <span className="text-muted-foreground truncate text-xs">
                  {p.group}
                </span>
              </span>
            </button>
            {open === p.slot && (
              <div className="px-3 pt-1 pb-3">
                <PhotoField key={`${p.slot}-${revision}`} photo={p} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
