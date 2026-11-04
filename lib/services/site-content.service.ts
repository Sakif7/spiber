import { connectToDatabase } from "@/lib/db/connect";
import {
  SiteContent,
  SiteContentRevision,
  type ISiteContentRevision,
  type SiteContentKind,
} from "@/lib/models/siteContent";
import type { Lean } from "@/lib/models/_shared";
import { routing, type Locale } from "@/i18n/routing";
import {
  COMPANY_KEY,
  HOME_SECTIONS_KEY,
  IMAGE_KEY_PREFIX,
  type SiteContentRow,
} from "@/lib/site-content/apply";
import {
  enclosingList,
  groupOf,
  isHrefKey,
  resizableList,
  whereOf,
} from "@/lib/site-content/catalogue";
import {
  CATALOGUE,
  findEntry,
  listContentEntries,
  rowsUnder,
  type ContentEntry,
  type TextEntry,
} from "@/lib/site-content/fields";
import { SITE_IMAGES, isSiteImageSlot } from "@/lib/site-content/images";
import { invalidateSiteContent } from "@/lib/site-content/overlay";
import { getAt, setAt } from "@/lib/site-content/paths";
import { revalidateSite } from "@/lib/site-content/revalidate";
import { checkHref, checkMessage } from "@/lib/site-content/validate";
import type {
  CompanyDetailsInput,
  SiteContentSaveInput,
} from "@/lib/schemas/site-content";
import { HOME_SECTIONS } from "@/lib/site-content/home-sections";

/**
 * Edits to the public website. Each write keeps a revision of what it replaced,
 * so anything can be undone from the history, and reaches the next page render
 * through `invalidateSiteContent`.
 */

export type SiteActor = { sub: string; email: string };

export type SiteContentResult =
  | { ok: true }
  | { ok: false; code: "not_found" | "invalid_input"; message?: string };

const fail = (
  code: "not_found" | "invalid_input",
  message?: string,
): SiteContentResult => ({ ok: false, code, message });

export async function loadSiteContentRows(): Promise<SiteContentRow[]> {
  await connectToDatabase();
  return SiteContent.find({}, { key: 1, kind: 1, value: 1 })
    .lean<SiteContentRow[]>()
    .exec();
}

/** Write or remove one row, with the revision that lets it be undone. */
async function commit(
  key: string,
  kind: SiteContentKind,
  where: string,
  next: unknown,
  actor: SiteActor,
) {
  const prior = await SiteContent.findOne({ key }).lean().exec();
  if (next === null) {
    if (!prior) return;
    await SiteContent.deleteOne({ key }).exec();
  } else {
    await SiteContent.updateOne(
      { key },
      { $set: { kind, value: next, updatedBy: actor.sub } },
      { upsert: true },
    ).exec();
  }
  await SiteContentRevision.create({
    key,
    kind,
    where,
    before: prior?.value ?? null,
    after: next,
    actorId: actor.sub,
    actorEmail: actor.email,
  });
}

function settle() {
  invalidateSiteContent();
  revalidateSite();
}

// ─────────────────────────────── text ───────────────────────────────

function checkLocale(
  entry: TextEntry,
  locale: Locale,
  value: string,
): string | null {
  if (entry.input === "href") return checkHref(value);
  // Read with `t.raw`: never compiled, so any character is safe.
  if (entry.raw) return null;
  return checkMessage(value, entry.originals[locale] || entry.originals.en);
}

async function saveText(
  key: string,
  values: Partial<Record<Locale, string>>,
  actor: SiteActor,
): Promise<SiteContentResult> {
  const rows = await loadSiteContentRows();
  const entry = findEntry(rows, key);
  if (!entry || entry.kind !== "text") return fail("not_found");

  const kept: Partial<Record<Locale, string>> = {};
  for (const locale of routing.locales) {
    const value = values[locale];
    if (value === undefined) continue;
    // Whitespace is how someone empties a text, and an address cannot be empty.
    const text = value.trim() ? value : "";
    const problem =
      text || entry.input === "href" ? checkLocale(entry, locale, text) : null;
    if (problem) return fail("invalid_input", problem);
    kept[locale] = text;
  }

  // Inside a list that has already been resized the row indexes are the list's
  // own, so the edit belongs in the list rather than beside it.
  const list = entry.listKey
    ? rows.find((r) => r.key === entry.listKey && r.kind === "list")
    : undefined;
  if (list && entry.listKey) {
    const relative = key.slice(entry.listKey.length + 1);
    let value = list.value as Record<string, unknown[]>;
    for (const locale of routing.locales) {
      if (kept[locale] === undefined) continue;
      value = {
        ...value,
        [locale]: setAt(value[locale], relative, kept[locale]),
      };
    }
    await commit(entry.listKey, "list", whereOf(entry.listKey), value, actor);
    settle();
    return { ok: true };
  }

  const changed = routing.locales.some(
    (l) => kept[l] !== undefined && kept[l] !== entry.originals[l],
  );
  await commit(key, "text", entry.where, changed ? kept : null, actor);
  settle();
  return { ok: true };
}

// ─────────────────────────────── lists ──────────────────────────────

const newId = (i: number) =>
  `item-${i + 1}-${Math.random().toString(36).slice(2, 7)}`;

/**
 * Check one locale's copy of a list against the first, and fill anything left
 * blank from English: an untranslated entry shows in English rather than as a
 * hole in the page.
 */
function normaliseList(
  node: unknown,
  fallback: unknown,
  path: string,
  depth: number,
): { value: unknown } | { problem: string } {
  if (depth > 5) return { problem: "That list is nested too deeply." };
  if (typeof fallback === "string") {
    const text = typeof node === "string" && node.trim() ? node : fallback;
    if (text.length > 5000) return { problem: "One of the texts is too long." };
    if (isHrefKey(path) && text) {
      const problem = checkHref(text);
      if (problem) return { problem };
    }
    return { value: text };
  }
  if (Array.isArray(fallback)) {
    const items = Array.isArray(node) ? node : [];
    const out: unknown[] = [];
    for (let i = 0; i < fallback.length; i++) {
      const r = normaliseList(items[i], fallback[i], `${path}.${i}`, depth + 1);
      if ("problem" in r) return r;
      out.push(r.value);
    }
    return { value: out };
  }
  if (fallback && typeof fallback === "object") {
    const source = (node && typeof node === "object" ? node : {}) as Record<
      string,
      unknown
    >;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fallback)) {
      const r = normaliseList(source[k], v, `${path}.${k}`, depth + 1);
      if ("problem" in r) return r;
      out[k] = r.value;
    }
    return { value: out };
  }
  return { problem: "That list has something in it that cannot be saved." };
}

/** Code addresses a list entry by `key` or `id`, so every entry needs one. */
function fillIdentifiers(items: unknown[]): unknown[] {
  return items.map((item, i) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const row = { ...(item as Record<string, unknown>) };
    for (const field of ["key", "id"]) {
      if (row[field] === "") row[field] = newId(i);
    }
    return row;
  });
}

async function saveList(
  key: string,
  values: { en: unknown[]; bn?: unknown[]; ja?: unknown[] },
  actor: SiteActor,
): Promise<SiteContentResult> {
  if (!resizableList(key) || enclosingList(key) !== key) {
    return fail("invalid_input", "That list has a fixed number of entries.");
  }
  if (!Array.isArray(getAt(CATALOGUE.en, key))) return fail("not_found");

  const english = normaliseList(values.en, values.en, key, 0);
  if ("problem" in english) return fail("invalid_input", english.problem);
  const en = fillIdentifiers(english.value as unknown[]);

  const value: Record<string, unknown> = { en };
  for (const locale of routing.locales) {
    if (locale === "en") continue;
    const r = normaliseList(values[locale], en, key, 0);
    if ("problem" in r) return fail("invalid_input", r.problem);
    value[locale] = r.value;
  }

  const rows = await loadSiteContentRows();
  // Single texts inside were by position; the list now owns its contents.
  for (const child of rowsUnder(rows, key)) {
    await SiteContent.deleteOne({ key: child.key }).exec();
  }
  await commit(key, "list", whereOf(key), value, actor);
  settle();
  return { ok: true };
}

// ────────────────────────────── photos ──────────────────────────────

async function saveImage(
  slot: string,
  src: string,
  actor: SiteActor,
): Promise<SiteContentResult> {
  if (!isSiteImageSlot(slot)) return fail("not_found");
  const def = SITE_IMAGES[slot];
  await commit(
    `${IMAGE_KEY_PREFIX}${slot}`,
    "image",
    `${def.group} › ${def.label}`,
    src && src !== def.src ? { src } : null,
    actor,
  );
  settle();
  return { ok: true };
}

export async function saveSiteContent(
  input: SiteContentSaveInput,
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  if (input.kind === "text") return saveText(input.key, input.values, actor);
  if (input.kind === "list") return saveList(input.key, input.values, actor);
  return saveImage(input.key, input.src, actor);
}

// ─────────────────────── company + homepage sections ─────────────────

export async function saveCompanyDetails(
  input: CompanyDetailsInput,
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  await commit(
    COMPANY_KEY,
    "data",
    "Company details",
    {
      ...input,
      offices: input.offices.map((o) => ({
        ...o,
        phoneHref: o.phone.replace(/[^\d+]/g, ""),
      })),
    },
    actor,
  );
  settle();
  return { ok: true };
}

export async function saveHomeSections(
  sections: { id: string; visible: boolean }[],
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  const known = new Set<string>(HOME_SECTIONS.map((s) => s.id));
  await commit(
    HOME_SECTIONS_KEY,
    "data",
    "Homepage sections",
    sections.filter((s) => known.has(s.id)),
    actor,
  );
  settle();
  return { ok: true };
}

// ──────────────────────────── reset + undo ───────────────────────────

/** Back to what shipped. Text inside a resized list goes back with its list. */
export async function resetSiteContent(
  key: string,
  actor: SiteActor,
): Promise<SiteContentResult> {
  const rows = await loadSiteContentRows();
  const row = rows.find((r) => r.key === key);
  const children = rowsUnder(rows, key);
  if (!row && children.length === 0) return fail("not_found");
  for (const child of children) {
    await SiteContent.deleteOne({ key: child.key }).exec();
  }
  await commit(key, row?.kind ?? "list", labelOf(key), null, actor);
  settle();
  return { ok: true };
}

/** Put a key back as it was before a change. Itself a change, so it can be undone. */
export async function restoreRevision(
  id: string,
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  const rev = await SiteContentRevision.findById(id)
    .lean<Lean<ISiteContentRevision>>()
    .exec()
    .catch(() => null);
  if (!rev) return fail("not_found");
  await commit(rev.key, rev.kind, rev.where, rev.before ?? null, actor);
  settle();
  return { ok: true };
}

function labelOf(key: string): string {
  if (key === COMPANY_KEY) return "Company details";
  if (key === HOME_SECTIONS_KEY) return "Homepage sections";
  if (key.startsWith(IMAGE_KEY_PREFIX)) {
    const slot = key.slice(IMAGE_KEY_PREFIX.length);
    if (isSiteImageSlot(slot)) {
      return `${SITE_IMAGES[slot].group} › ${SITE_IMAGES[slot].label}`;
    }
  }
  return whereOf(key);
}

// ────────────────────────────── reading ──────────────────────────────

export type ContentListQuery = {
  q?: string;
  group?: string;
  edited?: boolean;
  page: number;
  pageSize: number;
};

/** Searches every language, so whatever someone can read on the page finds it. */
export async function listContent(query: ContentListQuery) {
  const entries = listContentEntries(await loadSiteContentRows());
  const needle = query.q?.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (query.group && e.group !== query.group) return false;
    if (query.edited && !e.edited) return false;
    if (!needle) return true;
    const haystack =
      e.kind === "text"
        ? `${e.values.en}\n${e.values.bn}\n${e.values.ja}\n${e.where}`
        : e.where;
    return haystack.toLowerCase().includes(needle);
  });
  const start = (query.page - 1) * query.pageSize;
  return {
    items: filtered.slice(start, start + query.pageSize),
    total: filtered.length,
    pages: Math.max(1, Math.ceil(filtered.length / query.pageSize)),
  };
}

export async function getContentEntry(
  key: string,
): Promise<ContentEntry | null> {
  return findEntry(await loadSiteContentRows(), key);
}

/** Every locale's copy of a list, as it reads now. */
export async function getListValues(key: string) {
  const rows = await loadSiteContentRows();
  const row = rows.find((r) => r.key === key && r.kind === "list");
  const stored = row?.value as Record<string, unknown[]> | undefined;
  const textRows = rows.filter((r) => r.kind === "text");
  return Object.fromEntries(
    routing.locales.map((l) => {
      let list = stored?.[l] ?? (getAt(CATALOGUE[l], key) as unknown[]);
      for (const t of rowsUnder(textRows, key)) {
        const v = (t.value as Record<string, string>)[l];
        if (v) list = setAt(list, t.key.slice(key.length + 1), v);
      }
      return [l, list];
    }),
  ) as Record<Locale, unknown[]>;
}

export async function listRevisions(page: number, pageSize: number) {
  await connectToDatabase();
  const [items, total] = await Promise.all([
    SiteContentRevision.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean<Lean<ISiteContentRevision>[]>()
      .exec(),
    SiteContentRevision.countDocuments().exec(),
  ]);
  return {
    items,
    total,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export { groupOf };
