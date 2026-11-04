"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAfterSave } from "@/components/admin/ui/form-panel";
import { LocalizedInput } from "@/components/admin/ui/localized-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatApiError } from "@/lib/http/form-error";
import {
  humanize,
  isHiddenKey,
  isHrefKey,
  resizableList,
} from "@/lib/site-content/catalogue";
import { getAt, setAt } from "@/lib/site-content/paths";
import { routing } from "@/i18n/routing";

const API = "/api/admin/company/website/content";

type Lists = Record<string, unknown[]>;

/** What a new entry starts as: a blank copy of an existing one, or the declared shape. */
function blankOf(sample: unknown): unknown {
  if (typeof sample === "string") return "";
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === "object") {
    return Object.fromEntries(
      Object.entries(sample).map(([k, v]) => [k, blankOf(v)]),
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

/**
 * A list whose entries can be added, removed and moved. English sets the shape;
 * a language left blank shows the English on the site until someone translates
 * it. Nested lists (the bullets inside a programme) edit in place.
 */
export function SiteListForm({
  listKey,
  initialLocale,
}: {
  listKey: string;
  initialLocale?: string;
}) {
  const afterSave = useAfterSave();
  const [lists, setLists] = useState<Lists | null>(null);
  const [edited, setEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`${API}?key=${encodeURIComponent(listKey)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!live) return;
        if (json?.ok && json.data.list) {
          setLists(json.data.list);
          setEdited(json.data.entry.edited === true);
        } else {
          setError("This list could not be loaded.");
        }
      })
      .catch(() => live && setError("Network error."));
    return () => {
      live = false;
    };
  }, [listKey]);

  if (!lists) {
    return error ? (
      <p role="alert" className="text-destructive text-sm">
        {error}
      </p>
    ) : (
      <Loader2 className="text-muted-foreground size-5 animate-spin" />
    );
  }

  const send = async (init: RequestInit, url = API) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, init);
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const msg = formatApiError(json, "Could not save this list.");
        setError(msg);
        toast.error(msg);
        return false;
      }
      return true;
    } catch {
      setError("Network error.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  async function save() {
    const saved = await send({
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "list", key: listKey, values: lists }),
    });
    if (!saved) return;
    toast.success("Saved. It is live now.");
    afterSave(null);
  }

  async function reset() {
    if (!window.confirm("Put this whole list back to the original?")) return;
    const done = await send(
      { method: "DELETE" },
      `${API}?key=${encodeURIComponent(listKey)}`,
    );
    if (!done) return;
    toast.success("Back to the original");
    afterSave(null);
  }

  const renderField = (path: string, label: string) => {
    const full = `${listKey}.${path}`;
    if (isHrefKey(full)) {
      return (
        <div key={path} className="grid gap-1.5">
          <Label htmlFor={`f-${full}`}>{label}</Label>
          <Input
            id={`f-${full}`}
            value={String(getAt(lists.en, path) ?? "")}
            onChange={(e) =>
              setLists(eachLocale(lists, (l) => setAt(l, path, e.target.value)))
            }
          />
        </div>
      );
    }
    const text = (l: string) => String(getAt(lists[l], path) ?? "");
    return (
      <LocalizedInput
        key={path}
        label={label}
        value={Object.fromEntries(routing.locales.map((l) => [l, text(l)]))}
        onChange={(v) =>
          setLists(
            Object.fromEntries(
              Object.entries(lists).map(([l, list]) => [
                l,
                setAt(list, path, v[l as keyof typeof v] ?? ""),
              ]),
            ),
          )
        }
        textarea={text("en").length > 80}
        initialLocale={initialLocale}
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
    const add = () =>
      setLists(
        eachLocale(lists, (l) =>
          withArray(l, path, (a) => [
            ...a,
            def?.item !== undefined ? blankOf(def.item) : blankOf(a[0]),
          ]),
        ),
      );
    const move = (from: number, to: number) =>
      setLists(
        eachLocale(lists, (l) =>
          withArray(l, path, (a) => {
            const next = [...a];
            const [row] = next.splice(from, 1);
            next.splice(to, 0, row);
            return next;
          }),
        ),
      );
    const remove = (at: number) =>
      setLists(
        eachLocale(lists, (l) =>
          withArray(l, path, (a) => a.filter((_, i) => i !== at)),
        ),
      );
    return (
      <div key={path || "root"} className="grid gap-2">
        {path && <Label>{label}</Label>}
        {items.map((item, i) => (
          <div
            key={`${prefix}${i}`}
            className="border-border grid gap-3 rounded-md border p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground text-xs font-medium">
                {i + 1} of {items.length}
              </span>
              {def && (
                <span className="flex items-center gap-1">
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
            {renderNode(item, `${prefix}${i}`, "Text")}
          </div>
        ))}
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
    <div className="space-y-4 pb-4">
      {renderList(lists.en, "", "")}
      {error && (
        <p role="alert" className="text-destructive m-0 text-sm">
          {error}
        </p>
      )}
      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4">
        <Button type="button" disabled={busy} onClick={save}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Saving…" : "Save"}
        </Button>
        {edited && (
          <Button type="button" variant="ghost" disabled={busy} onClick={reset}>
            Back to original
          </Button>
        )}
      </div>
    </div>
  );
}
