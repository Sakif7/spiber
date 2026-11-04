"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { LocalizedInput } from "@/components/admin/ui/localized-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  humanize,
  isHiddenKey,
  isHrefKey,
  resizableList,
} from "@/lib/site-content/catalogue";
import { getAt, setAt } from "@/lib/site-content/paths";
import { cn } from "@/lib/cn";
import { routing } from "@/i18n/routing";
import {
  WEBSITE_API,
  call,
  useDraftSave,
  useEditor,
  useLoad,
} from "./editor-context";
import { FieldError } from "./fields";

const CONTENT_API = `${WEBSITE_API}/content`;

type Lists = Record<string, unknown[]>;

/** What a new entry starts as: a blank copy of an existing one, or the declared shape. */
function blankOf(sample: unknown): unknown {
  if (typeof sample === "string") return "";
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === "object") {
    return Object.fromEntries(
      Object.entries(sample).map(([k, v]) => [
        k,
        k === "key" || k === "id"
          ? `item-${Math.random().toString(36).slice(2, 9)}`
          : blankOf(v),
      ]),
    );
  }
  return "";
}

/** Apply one change to every language's copy, so entries stay lined up. */
function eachLocale(
  lists: Lists,
  change: (list: unknown[]) => unknown[],
): Lists {
  return Object.fromEntries(
    Object.entries(lists).map(([l, list]) => [l, change(list)]),
  );
}

/** Replace the array at `path` inside a list; "" is the list itself. */
function withArray(
  root: unknown[],
  path: string,
  change: (items: unknown[]) => unknown[],
): unknown[] {
  if (!path) return change(root);
  const items = getAt(root, path);
  return setAt(root, path, change(Array.isArray(items) ? items : []));
}

/** The first text in an entry, so a closed entry can be told from its neighbours. */
function summaryOf(item: unknown): string {
  if (typeof item === "string") return item;
  if (Array.isArray(item)) return item.length ? summaryOf(item[0]) : "";
  if (item && typeof item === "object") {
    for (const [k, v] of Object.entries(item)) {
      if (k === "key" || k === "id" || k === "href") continue;
      const text = summaryOf(v);
      if (text) return text;
    }
  }
  return "";
}

/** A list that can grow, opened on the entry that was clicked. */
export function ListEditor({
  listKey,
  focusIndex,
  title,
}: {
  listKey: string;
  focusIndex?: number | null;
  /** What to call it, when its place in the catalogue would read oddly. */
  title?: string;
}) {
  const { revision } = useEditor();
  const { data, error } = useLoad<{
    entry: { edited: boolean; where: string };
    list: Lists;
  }>(`${CONTENT_API}?key=${encodeURIComponent(listKey)}`);

  if (error) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {error}
      </p>
    );
  }
  if (!data) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  return (
    <ListForm
      key={`${listKey}-${revision}`}
      listKey={listKey}
      initial={data.list}
      edited={data.entry.edited}
      where={title ?? data.entry.where}
      focusIndex={focusIndex ?? null}
    />
  );
}

function ListForm({
  listKey,
  initial,
  edited,
  where,
  focusIndex,
}: {
  listKey: string;
  initial: Lists;
  edited: boolean;
  where: string;
  focusIndex: number | null;
}) {
  const { locale, post, reload } = useEditor();
  const { save, error } = useDraftSave(CONTENT_API);
  const [lists, setLists] = useState<Lists>(initial);
  const [openEntry, setOpenEntry] = useState<number | null>(focusIndex);

  function commit(next: Lists) {
    setLists(next);
    save({ kind: "list", key: listKey, values: next });
  }

  async function backToOriginal() {
    if (!window.confirm("Put this whole list back to the original?")) return;
    const result = await call(
      `${CONTENT_API}?key=${encodeURIComponent(listKey)}`,
      { method: "DELETE" },
    );
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    reload();
  }

  const renderField = (path: string, label: string) => {
    const full = `${listKey}.${path}`;
    if (isHrefKey(full)) {
      return (
        <div key={path} className="grid gap-1.5">
          <Label htmlFor={`f-${full}`}>{label}</Label>
          <Input
            id={`f-${full}`}
            list="site-paths"
            value={String(getAt(lists.en, path) ?? "")}
            onChange={(e) =>
              commit(eachLocale(lists, (l) => setAt(l, path, e.target.value)))
            }
          />
        </div>
      );
    }
    const text = (l: string) => String(getAt(lists[l], path) ?? "");
    return (
      <LocalizedInput
        key={path}
        stacked
        label={label}
        value={Object.fromEntries(routing.locales.map((l) => [l, text(l)]))}
        onChange={(v) => {
          const before = text(locale);
          const after = v[locale] ?? "";
          if (before !== after) {
            post({ type: "patch-text", key: full, prev: before, next: after });
          }
          commit(
            Object.fromEntries(
              Object.entries(lists).map(([l, list]) => [
                l,
                setAt(list, path, v[l as keyof typeof v] ?? ""),
              ]),
            ),
          );
        }}
        textarea={text("en").length > 80}
        highlightLocale={locale}
      />
    );
  };

  const renderNode = (node: unknown, path: string, label: string) => {
    if (typeof node === "string") return renderField(path, label);
    if (Array.isArray(node)) return renderList(node, path, label);
    if (node && typeof node === "object") {
      return (
        <div key={path} className="grid gap-3">
          {Object.entries(node)
            .filter(([k]) => !isHiddenKey(`${listKey}.${path}.${k}`))
            .map(([k, v]) => renderNode(v, `${path}.${k}`, humanize(k)))}
        </div>
      );
    }
    return null;
  };

  const renderList = (items: unknown[], path: string, label: string) => {
    const full = path ? `${listKey}.${path}` : listKey;
    const def = resizableList(full);
    const prefix = path ? `${path}.` : "";
    const top = path === "";
    const add = () => {
      const blank =
        def?.item !== undefined ? blankOf(def.item) : blankOf(items[0]);
      commit(
        eachLocale(lists, (l) => withArray(l, path, (a) => [...a, blank])),
      );
      if (top) setOpenEntry(items.length);
    };
    const move = (from: number, to: number) => {
      commit(
        eachLocale(lists, (l) =>
          withArray(l, path, (a) => {
            const next = [...a];
            const [row] = next.splice(from, 1);
            next.splice(to, 0, row);
            return next;
          }),
        ),
      );
      if (top && openEntry === from) setOpenEntry(to);
    };
    const remove = (at: number) => {
      if (!window.confirm(`Remove entry ${at + 1}?`)) return;
      commit(
        eachLocale(lists, (l) =>
          withArray(l, path, (a) => a.filter((_, i) => i !== at)),
        ),
      );
      if (top) setOpenEntry(null);
    };
    return (
      <div key={path || "root"} className="grid gap-2">
        {path && <Label>{label}</Label>}
        {items.map((item, i) => {
          const open = !top || openEntry === i;
          return (
            <div
              key={`${prefix}${i}`}
              className={cn(
                "border-border rounded-md border",
                open && "bg-card",
              )}
            >
              <div className="flex items-center gap-1 p-1.5">
                {top ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    className="hover:bg-accent flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-left text-sm"
                    onClick={() => setOpenEntry(open ? null : i)}
                  >
                    <ChevronRight
                      className={cn(
                        "size-4 shrink-0 transition-transform",
                        open && "rotate-90",
                      )}
                      aria-hidden
                    />
                    <span className="truncate">
                      {summaryOf(item) || `Entry ${i + 1}`}
                    </span>
                  </button>
                ) : (
                  <span className="text-muted-foreground min-w-0 flex-1 px-1 text-xs font-medium">
                    {i + 1} of {items.length}
                  </span>
                )}
                {def && (
                  <span className="flex shrink-0 items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Move entry ${i + 1} up`}
                      disabled={i === 0}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Move entry ${i + 1} down`}
                      disabled={i === items.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Remove entry ${i + 1}`}
                      className="text-destructive hover:text-destructive"
                      onClick={() => remove(i)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </span>
                )}
              </div>
              {open && (
                <div className="grid gap-3 px-3 pt-1 pb-3">
                  {renderNode(item, `${prefix}${i}`, "Text")}
                </div>
              )}
            </div>
          );
        })}
        {def && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit gap-1.5"
            onClick={add}
          >
            <Plus className="size-4" />
            Add entry
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-semibold">{where || humanize(listKey)}</h3>
      {renderList(lists.en, "", "")}
      <FieldError message={error} />
      {edited && (
        <div>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-muted-foreground h-auto p-0 text-xs"
            onClick={backToOriginal}
          >
            Back to original
          </Button>
        </div>
      )}
    </div>
  );
}
