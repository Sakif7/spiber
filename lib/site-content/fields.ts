import en from "@/messages/en.json";
import bn from "@/messages/bn.json";
import ja from "@/messages/ja.json";
import { routing, type Locale } from "@/i18n/routing";
import { applyRows, type SiteContentRow } from "./apply";
import {
  enclosingList,
  groupOf,
  isHiddenKey,
  isHrefKey,
  resizableList,
  whereOf,
} from "./catalogue";
import { getAt, isUnder } from "./paths";
import { messageSlots } from "./validate";

/** The catalogue as it shipped, per locale. */
export const CATALOGUE: Record<Locale, Record<string, unknown>> = {
  en,
  bn,
  ja,
};

export type LocalizedText = Record<Locale, string>;

export type TextEntry = {
  kind: "text";
  key: string;
  group: string;
  where: string;
  /** How it edits: one line, a paragraph, or an address. */
  input: "line" | "paragraph" | "href";
  values: LocalizedText;
  originals: LocalizedText;
  edited: boolean;
  /** It has its own row, so it can go back to the original by itself. */
  resettable: boolean;
  /** Changed in the editor and not published yet. */
  unpublished: boolean;
  /** `{name}` slots the original has; the form says to keep them. */
  slots: string[];
  /** Read with `t.raw`, so never compiled as ICU. */
  raw: boolean;
  /** The resizable list holding this text, if any. */
  listKey: string | null;
};

export type ListEntry = {
  kind: "list";
  key: string;
  group: string;
  where: string;
  count: number;
  edited: boolean;
  unpublished: boolean;
};

export type ContentEntry = TextEntry | ListEntry;

function textAt(root: unknown, key: string): string {
  const v = getAt(root, key);
  return typeof v === "string" ? v : "";
}

/**
 * Everything a person can edit, read from the catalogue as it stands now, so an
 * entry added to a list shows up and a removed one does not.
 */
export function listContentEntries(
  rows: SiteContentRow[],
  draftKeys: Set<string> = new Set(),
): ContentEntry[] {
  const merged = Object.fromEntries(
    routing.locales.map((l) => [l, applyRows(CATALOGUE[l], rows, l)]),
  ) as Record<Locale, Record<string, unknown>>;
  const editedKeys = new Set(rows.map((r) => r.key));
  const out: ContentEntry[] = [];

  const walk = (node: unknown, path: string, inArray: boolean) => {
    if (path && isHiddenKey(path)) return;
    if (typeof node === "string") {
      const listKey = enclosingList(path);
      const original = textAt(CATALOGUE.en, path);
      out.push({
        kind: "text",
        key: path,
        group: groupOf(path),
        where: whereOf(path),
        input: isHrefKey(path)
          ? "href"
          : node.length > 80 || node.includes("\n")
            ? "paragraph"
            : "line",
        values: {
          en: textAt(merged.en, path),
          bn: textAt(merged.bn, path),
          ja: textAt(merged.ja, path),
        },
        originals: {
          en: original,
          bn: textAt(CATALOGUE.bn, path),
          ja: textAt(CATALOGUE.ja, path),
        },
        edited:
          editedKeys.has(path) || (listKey !== null && editedKeys.has(listKey)),
        resettable: editedKeys.has(path),
        unpublished:
          draftKeys.has(path) || (listKey !== null && draftKeys.has(listKey)),
        slots: messageSlots(original),
        raw: inArray,
        listKey,
      });
      return;
    }
    if (Array.isArray(node)) {
      if (resizableList(path) && enclosingList(path) === path) {
        out.push({
          kind: "list",
          key: path,
          group: groupOf(path),
          where: whereOf(path),
          count: node.length,
          edited: editedKeys.has(path),
          unpublished: draftKeys.has(path),
        });
      }
      node.forEach((item, i) => walk(item, `${path}.${i}`, true));
      return;
    }
    if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) {
        if (!path && k === "__site") continue;
        walk(v, path ? `${path}.${k}` : k, inArray);
      }
    }
  };
  walk(merged.en, "", false);
  return out;
}

export function findEntry(
  rows: SiteContentRow[],
  key: string,
): ContentEntry | null {
  return listContentEntries(rows).find((e) => e.key === key) ?? null;
}

/** Rows that sit under a list, which replacing the list makes meaningless. */
export function rowsUnder(rows: SiteContentRow[], key: string) {
  return rows.filter((r) => r.key !== key && isUnder(r.key, key));
}
