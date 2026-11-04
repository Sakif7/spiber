"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Loader2,
  MousePointerClick,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type {
  ComponentView,
  PhotoView,
} from "@/lib/services/site-content.service";
import type { RecordsLink, ResolvedSection } from "@/lib/site-content/pages";
import {
  WEBSITE_API,
  useDraftSave,
  useEditor,
  useLoad,
} from "./editor-context";
import { FieldError, PhotoField, SitePathOptions, TextField } from "./fields";
import { ListEditor } from "./list-editor";
import type { MarkedText, Selection } from "./protocol";
import { CompanyEditor } from "./company-editor";
import { TeamEditor } from "./team-editor";
import { isEditorMessage } from "./protocol";

/** A flat group this long reads better with the clicked text on its own first. */
const MANY_FIELDS = 8;

/** The panel for whatever was clicked in the preview. */
export function SelectedPanel({
  selection,
  pageId,
  records,
}: {
  selection: Selection | null;
  pageId: string | undefined;
  /** Where the rows on this page are edited, if it shows any. */
  records: RecordsLink | undefined;
}) {
  if (!selection) {
    return (
      <div className="text-muted-foreground grid justify-items-center gap-2 py-10 text-center text-sm">
        <MousePointerClick className="size-6" aria-hidden />
        <p className="max-w-64">
          Click any text, photo or section in the preview to change it here.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <SitePathOptions id="site-paths" />
      {selection.kind === "text" && <TextSelection keys={selection.keys} />}
      {selection.kind === "image" && <LoadedPhoto slot={selection.slot} />}
      {selection.kind === "company" && <CompanyEditor />}
      {selection.kind === "team" && <TeamEditor focusId={selection.id} />}
      {selection.kind === "record" && (
        <div className="grid gap-3">
          <p className="text-sm">
            {`This comes from ${selection.label}, which has its own page in the admin.`}
          </p>
          <Button asChild size="sm" className="w-fit gap-1.5">
            <Link href={selection.href} target="_blank">
              <ExternalLink className="size-4" aria-hidden />
              {`Open ${selection.label}`}
            </Link>
          </Button>
        </div>
      )}
      {selection.kind === "other" &&
        (records ? (
          <div className="grid gap-3">
            <p className="text-sm">
              {`This comes from ${records.label}, which has its own page in the admin.`}
            </p>
            <Button asChild size="sm" className="w-fit gap-1.5">
              <Link href={records.href} target="_blank">
                <ExternalLink className="size-4" aria-hidden />
                {`Open ${records.label}`}
              </Link>
            </Button>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            This is not text the editor holds: it comes from a record, or the
            site works it out.
          </p>
        ))}
      {selection.section && (
        <SectionControls
          section={selection.section}
          label={selection.sectionLabel}
          pageId={pageId}
          full={selection.kind === "section"}
        />
      )}
    </div>
  );
}

/** One clicked text can be several catalogue entries; show each component once. */
function TextSelection({ keys }: { keys: string[] }) {
  const parents = new Set<string>();
  const unique = keys.filter((key) => {
    const parent = key.slice(0, key.lastIndexOf("."));
    if (parents.has(parent)) return false;
    parents.add(parent);
    return true;
  });
  return (
    <>
      {unique.map((key) => (
        <ComponentEditor key={key} entryKey={key} />
      ))}
    </>
  );
}

export function ComponentEditor({
  entryKey,
  only,
}: {
  entryKey: string;
  /** Just this text, without the rest of its group. */
  only?: boolean;
}) {
  const { revision } = useEditor();
  const { data, error } = useLoad<ComponentView>(
    `${WEBSITE_API}/component?key=${encodeURIComponent(entryKey)}`,
  );
  const [showAll, setShowAll] = useState(false);

  if (error) {
    return (
      <p className="text-muted-foreground text-sm">
        This text cannot be edited here.
      </p>
    );
  }
  if (!data) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  if (data.list) {
    return (
      <div className="grid gap-4">
        <ListEditor listKey={data.list.key} focusIndex={data.list.index} />
        {data.photos.map((photo) => (
          <PhotoField key={`${photo.slot}-${revision}`} photo={photo} />
        ))}
      </div>
    );
  }

  const many = data.fields.length > MANY_FIELDS;
  const first = data.fields.filter((f) => f.key === entryKey);
  if (only) {
    return (
      <>
        {first.map((f) => (
          <TextField key={`${f.key}-${revision}`} entry={f} />
        ))}
      </>
    );
  }
  // A button's address beside it, however long its group: `cta` and `ctaHref`,
  // `ctaLabel` and `ctaHref`.
  const base = entryKey.replace(/Label$/, "");
  const links = data.fields.filter(
    (f) =>
      f.key !== entryKey && f.key.startsWith(base) && f.key.endsWith("Href"),
  );
  const rest = data.fields.filter(
    (f) => f.key !== entryKey && !links.includes(f),
  );

  return (
    <div className="grid gap-4" key={revision}>
      <h3 className="text-sm font-semibold">{data.title}</h3>
      {first.map((f) => (
        <TextField key={f.key} entry={f} focused />
      ))}
      {links.map((f) => (
        <TextField key={f.key} entry={f} />
      ))}
      {many && !showAll ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => setShowAll(true)}
        >
          {`Show the other ${rest.length} texts in this group`}
        </Button>
      ) : (
        rest.map((f) => <TextField key={f.key} entry={f} />)
      )}
      {data.photos.map((photo) => (
        <PhotoField key={photo.slot} photo={photo} />
      ))}
    </div>
  );
}

function LoadedPhoto({ slot }: { slot: string }) {
  const { revision } = useEditor();
  const { data } = useLoad<PhotoView>(
    `${WEBSITE_API}/photos?slot=${encodeURIComponent(slot)}`,
  );
  if (!data) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  return <PhotoField key={`${slot}-${revision}`} photo={data} />;
}

/** Show, hide or move the section something sits in. */
function SectionControls({
  section,
  label,
  pageId,
  full,
}: {
  section: string;
  label: string | null;
  pageId: string | undefined;
  full: boolean;
}) {
  const { post, select, revision } = useEditor();
  // "<page id>/<section id>", and a page id can itself hold slashes.
  const id = section.slice(section.lastIndexOf("/") + 1);
  const page = section.slice(0, section.lastIndexOf("/")) || pageId || "";
  const { data } = useLoad<{ sections: ResolvedSection[] }>(
    `${WEBSITE_API}/sections?page=${encodeURIComponent(page)}`,
  );
  const [texts, setTexts] = useState<MarkedText[]>([]);

  // The frame lists what this section holds when asked.
  useEffect(() => {
    if (!full) return;
    const onMessage = (e: MessageEvent) => {
      if (
        e.origin === window.location.origin &&
        isEditorMessage<{
          type: string;
          section?: string;
          items?: MarkedText[];
        }>(e.data) &&
        e.data.type === "texts" &&
        e.data.section === section
      ) {
        setTexts(e.data.items ?? []);
      }
    };
    window.addEventListener("message", onMessage);
    post({ type: "collect", section });
    return () => window.removeEventListener("message", onMessage);
  }, [full, post, section]);

  return (
    <div className="border-border grid gap-3 border-t pt-3">
      <p className="text-muted-foreground text-xs font-medium">
        {`Section: ${label ?? id}`}
      </p>
      {data && (
        <SectionRow
          key={revision}
          page={page}
          id={id}
          sections={data.sections}
        />
      )}
      {full && texts.length > 0 && (
        <div className="grid gap-1">
          {texts.map((t) => (
            <button
              key={t.key}
              type="button"
              className="hover:bg-accent truncate rounded px-2 py-1 text-left text-sm"
              onClick={() => {
                post({ type: "reveal", key: t.key });
                select({
                  kind: "text",
                  keys: [t.key],
                  section,
                  sectionLabel: label,
                });
              }}
            >
              {t.text || t.key}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionRow({
  page,
  id,
  sections: initial,
}: {
  page: string;
  id: string;
  sections: ResolvedSection[];
}) {
  const { save, error } = useDraftSave(`${WEBSITE_API}/sections`);
  const [sections, setSections] = useState(initial);
  const at = sections.findIndex((s) => s.id === id);
  const me = sections[at];
  if (!me) return null;
  if (me.locked) {
    return (
      <p className="text-muted-foreground text-xs">
        This section stays in its place on this page.
      </p>
    );
  }

  function commit(next: ResolvedSection[]) {
    setSections(next);
    save({
      page,
      sections: next
        .filter((s) => !s.locked)
        .map((s) => ({ id: s.id, visible: s.visible })),
    });
  }
  function move(by: -1 | 1) {
    // Past a locked section, which keeps its own position.
    let to = at + by;
    while (sections[to]?.locked) to += by;
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    [next[at], next[to]] = [next[to], next[at]];
    commit(next);
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Switch
          id={`section-${id}`}
          checked={me.visible}
          onCheckedChange={(visible) =>
            commit(sections.map((s) => (s.id === id ? { ...s, visible } : s)))
          }
        />
        <Label htmlFor={`section-${id}`}>Show this section</Label>
      </div>
      <span className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Move section up"
          disabled={at === 0}
          onClick={() => move(-1)}
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="Move section down"
          disabled={at === sections.length - 1}
          onClick={() => move(1)}
        >
          <ArrowDown className="size-3.5" />
        </Button>
      </span>
      <FieldError message={error} />
    </div>
  );
}
