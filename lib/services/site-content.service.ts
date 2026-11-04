import { randomBytes } from "node:crypto";
import { connectToDatabase } from "@/lib/db/connect";
import {
  SiteContent,
  SiteContentDraft,
  SiteContentRevision,
  type ISiteContentDraft,
  type ISiteContentRevision,
  type SiteContentKind,
} from "@/lib/models/siteContent";
import type { Lean } from "@/lib/models/_shared";
import { routing, type Locale } from "@/i18n/routing";
import {
  COMPANY_KEY,
  IMAGE_KEY_PREFIX,
  TEAM_KEY,
  sectionsKey,
  withDrafts,
  type SiteContentRow,
} from "@/lib/site-content/apply";
import {
  enclosingList,
  groupOf,
  humanize,
  isHrefKey,
  resizableList,
  whereOf,
} from "@/lib/site-content/catalogue";
import {
  DEFAULT_COMPANY,
  type CompanyDetails,
} from "@/lib/site-content/company";
import {
  CATALOGUE,
  findEntry,
  listContentEntries,
  rowsUnder,
  type ContentEntry,
  type TextEntry,
} from "@/lib/site-content/fields";
import {
  SITE_IMAGES,
  isSiteImageSlot,
  type SiteImage,
} from "@/lib/site-content/images";
import {
  invalidateSiteContent,
  invalidateSitePreview,
} from "@/lib/site-content/overlay";
import {
  pageById,
  resolveSections,
  type ResolvedSection,
  type SectionSetting,
} from "@/lib/site-content/pages";
import { getAt, isUnder, setAt } from "@/lib/site-content/paths";
import { revalidateSite } from "@/lib/site-content/revalidate";
import { checkHref, checkMessage } from "@/lib/site-content/validate";
import type {
  CompanyDetailsInput,
  SiteContentSaveInput,
} from "@/lib/schemas/site-content";
import type { TeamPerson } from "@/lib/schemas/team";

/**
 * The website editor's writes. Everything lands in `site_content_drafts`, which
 * only the editor's preview reads; visitors see `site_content`, which changes on
 * Publish alone. Each published change keeps a revision of what it replaced, so a
 * whole publish can be undone.
 */

export type SiteActor = { sub: string; email: string };

export type SiteContentResult =
  | { ok: true }
  | { ok: false; code: "not_found" | "invalid_input"; message?: string };

const fail = (
  code: "not_found" | "invalid_input",
  message?: string,
): SiteContentResult => ({ ok: false, code, message });

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export async function loadSiteContentRows(): Promise<SiteContentRow[]> {
  await connectToDatabase();
  return SiteContent.find({}, { key: 1, kind: 1, value: 1 })
    .lean<SiteContentRow[]>()
    .exec();
}

async function loadDraftRows(): Promise<SiteContentRow[]> {
  await connectToDatabase();
  return SiteContentDraft.find({}, { key: 1, kind: 1, value: 1 })
    .lean<SiteContentRow[]>()
    .exec();
}

/** What the editor is working from: the published rows with its drafts on top. */
async function editorRows() {
  const [rows, drafts] = await Promise.all([
    loadSiteContentRows(),
    loadDraftRows(),
  ]);
  return {
    rows: withDrafts(rows, drafts),
    draftKeys: new Set(drafts.map((d) => d.key)),
  };
}

/**
 * Keep one change as a draft. A value that matches what is published is no change
 * at all, so typing something back removes the draft, and the count stays honest.
 */
async function stage(
  key: string,
  kind: SiteContentKind,
  where: string,
  next: unknown,
  actor: SiteActor,
) {
  const published = await SiteContent.findOne({ key }).lean().exec();
  if (same(published?.value, next)) {
    await SiteContentDraft.deleteOne({ key }).exec();
  } else {
    await SiteContentDraft.updateOne(
      { key },
      {
        $set: {
          kind,
          where,
          value: next,
          updatedBy: actor.sub,
          actorEmail: actor.email,
        },
      },
      { upsert: true },
    ).exec();
  }
  invalidateSitePreview();
}

/** Write or remove one published row, with the revision that lets it be undone. */
async function commit(
  key: string,
  kind: SiteContentKind,
  where: string,
  next: unknown,
  actor: SiteActor,
  publishId: string,
) {
  const prior = await SiteContent.findOne({ key }).lean().exec();
  if (same(prior?.value, next)) return false;
  if (next === null || next === undefined) {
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
    after: next ?? null,
    publishId,
    actorId: actor.sub,
    actorEmail: actor.email,
  });
  return true;
}

function settle() {
  invalidateSiteContent();
  revalidateSite();
}

const newPublishId = () => `pub_${randomBytes(9).toString("hex")}`;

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
  const { rows } = await editorRows();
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
    await stage(entry.listKey, "list", whereOf(entry.listKey), value, actor);
    return { ok: true };
  }

  const changed = routing.locales.some(
    (l) => kept[l] !== undefined && kept[l] !== entry.originals[l],
  );
  await stage(key, "text", entry.where, changed ? kept : null, actor);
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
  // Six is the footer's: column › section › link › label.
  if (depth > 6) return { problem: "That list is nested too deeply." };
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

  const { rows } = await editorRows();
  // Single texts inside were by position; the list now owns its contents.
  for (const child of rowsUnder(rows, key)) {
    await stage(child.key, child.kind, whereOf(child.key), null, actor);
  }
  await stage(key, "list", whereOf(key), value, actor);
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
  await stage(
    `${IMAGE_KEY_PREFIX}${slot}`,
    "image",
    `${def.group} › ${def.label}`,
    src && src !== def.src ? { src } : null,
    actor,
  );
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

// ───────────────── company, sections, managing body ──────────────────

export async function saveCompanyDetails(
  input: CompanyDetailsInput,
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  await stage(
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
  return { ok: true };
}

export async function saveSections(
  pageId: string,
  sections: SectionSetting[],
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  const page = pageById(pageId);
  if (!page?.sections) return fail("not_found");
  const known = new Set(page.sections.map((s) => s.id));
  await stage(
    sectionsKey(pageId),
    "data",
    `${page.label} › Sections`,
    sections.filter((s) => known.has(s.id)),
    actor,
  );
  return { ok: true };
}

export async function saveTeam(
  people: TeamPerson[],
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  await stage(TEAM_KEY, "data", "Managing body", people, actor);
  return { ok: true };
}

// ───────────────────── back to original, discard ─────────────────────

/** Back to what shipped, as a draft. Text inside a list goes back with its list. */
export async function resetSiteContent(
  key: string,
  actor: SiteActor,
): Promise<SiteContentResult> {
  const { rows } = await editorRows();
  const row = rows.find((r) => r.key === key);
  const children = rowsUnder(rows, key);
  if (!row && children.length === 0) return fail("not_found");
  for (const child of children) {
    await stage(child.key, child.kind, whereOf(child.key), null, actor);
  }
  await stage(key, row?.kind ?? "list", labelOf(key), null, actor);
  return { ok: true };
}

/** Forget unpublished changes: one, with anything under it, or all of them. */
export async function discardDrafts(
  key?: string,
): Promise<{ removed: number }> {
  await connectToDatabase();
  let filter = {};
  if (key) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter = { key: { $regex: `^${escaped}(\\.|$)` } };
  }
  const { deletedCount } = await SiteContentDraft.deleteMany(filter).exec();
  invalidateSitePreview();
  return { removed: deletedCount ?? 0 };
}

export type OrphanRow = {
  key: string;
  where: string;
  /** What it said, in English, so a person can put it where it belongs now. */
  text: string;
};

/**
 * Published edits to text the code has since moved or renamed. `applyRows` ignores
 * them, so the site shows the original; they are listed instead of lost silently.
 */
export async function listOrphans(): Promise<OrphanRow[]> {
  const rows = await loadSiteContentRows();
  return rows
    .filter(
      (r) =>
        (r.kind === "text" && typeof getAt(CATALOGUE.en, r.key) !== "string") ||
        (r.kind === "list" && !Array.isArray(getAt(CATALOGUE.en, r.key))),
    )
    .map((r) => ({
      key: r.key,
      where: whereOf(r.key) || r.key,
      text:
        r.kind === "text"
          ? String((r.value as Record<string, string>).en ?? "")
          : JSON.stringify((r.value as Record<string, unknown>).en ?? []).slice(
              0,
              300,
            ),
    }));
}

export type DraftRow = {
  key: string;
  kind: SiteContentKind;
  where: string;
  actorEmail: string | null;
  updatedAt: Date;
  /** It goes back to what shipped when published. */
  resets: boolean;
};

/** What Publish would send live. Rows a list took over are not shown twice. */
export async function listDrafts(): Promise<DraftRow[]> {
  await connectToDatabase();
  const drafts = await SiteContentDraft.find()
    .sort({ updatedAt: -1 })
    .lean<Lean<ISiteContentDraft>[]>()
    .exec();
  const lists = drafts.filter((d) => d.kind === "list").map((d) => d.key);
  return drafts
    .filter(
      (d) => !lists.some((list) => d.key !== list && isUnder(d.key, list)),
    )
    .map((d) => ({
      key: d.key,
      kind: d.kind,
      where: d.where || labelOf(d.key),
      actorEmail: d.actorEmail ?? null,
      updatedAt: d.updatedAt,
      resets: d.value === null,
    }));
}

// ─────────────────────────── publish + undo ──────────────────────────

export type PublishResult = { published: number; failed: number };

/**
 * Send every draft live. Each row is its own write (no transactions on this
 * database), so one that fails stays a draft and can be published again. A draft
 * edited while this runs is left in place rather than deleted unseen.
 */
export async function publishDrafts(actor: SiteActor): Promise<PublishResult> {
  await connectToDatabase();
  const drafts = await SiteContentDraft.find()
    .lean<Lean<ISiteContentDraft>[]>()
    .exec();
  const publishId = newPublishId();
  let published = 0;
  let failed = 0;
  for (const d of drafts) {
    try {
      if (await commit(d.key, d.kind, d.where, d.value, actor, publishId)) {
        published++;
      }
      await SiteContentDraft.deleteOne({
        _id: d._id,
        updatedAt: d.updatedAt,
      }).exec();
    } catch {
      failed++;
    }
  }
  settle();
  return { published, failed };
}

/**
 * Put back what a publish replaced, newest first. Itself a publish, so it can be
 * undone too. An id that is a single revision is a change from before drafts.
 */
export async function undoPublish(
  id: string,
  actor: SiteActor,
): Promise<SiteContentResult> {
  await connectToDatabase();
  const revisions = id.startsWith("pub_")
    ? await SiteContentRevision.find({ publishId: id })
        .sort({ createdAt: -1 })
        .lean<Lean<ISiteContentRevision>[]>()
        .exec()
    : await SiteContentRevision.find({ _id: id })
        .lean<Lean<ISiteContentRevision>[]>()
        .exec()
        .catch(() => []);
  if (revisions.length === 0) return fail("not_found");
  const publishId = newPublishId();
  for (const rev of revisions) {
    await commit(rev.key, rev.kind, rev.where, rev.before, actor, publishId);
  }
  settle();
  return { ok: true };
}

export type PublishRow = {
  id: string;
  at: Date;
  actorEmail: string | null;
  count: number;
  wheres: string[];
};

/** Published changes, newest first; those made together are one row. */
export async function listPublishes(page: number, pageSize: number) {
  await connectToDatabase();
  const groups = await SiteContentRevision.aggregate<
    PublishRow & { _id: string }
  >([
    {
      $addFields: {
        group: { $ifNull: ["$publishId", { $toString: "$_id" }] },
      },
    },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$group",
        at: { $first: "$createdAt" },
        actorEmail: { $first: "$actorEmail" },
        count: { $sum: 1 },
        wheres: { $push: "$where" },
      },
    },
    { $sort: { at: -1 } },
    {
      $facet: {
        items: [{ $skip: (page - 1) * pageSize }, { $limit: pageSize }],
        total: [{ $count: "n" }],
      },
    },
  ]).exec();
  const facet = groups[0] as unknown as {
    items: (PublishRow & { _id: string })[];
    total: { n: number }[];
  };
  const total = facet?.total[0]?.n ?? 0;
  return {
    items: (facet?.items ?? []).map((g) => ({
      id: g._id,
      at: g.at,
      actorEmail: g.actorEmail ?? null,
      count: g.count,
      wheres: g.wheres.slice(0, 6),
    })),
    total,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

function labelOf(key: string): string {
  if (key === COMPANY_KEY) return "Company details";
  if (key === TEAM_KEY) return "Managing body";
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
  const { rows, draftKeys } = await editorRows();
  const entries = listContentEntries(rows, draftKeys);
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
  const { rows, draftKeys } = await editorRows();
  return listContentEntries(rows, draftKeys).find((e) => e.key === key) ?? null;
}

function listValues(rows: SiteContentRow[], key: string) {
  const row = rows.find((r) => r.key === key && r.kind === "list");
  const stored = row?.value as Record<string, unknown[]> | undefined;
  // What sits inside it: a list that was resized on its own before this one could
  // be, then single texts. The outer ones first, as `applyRows` lays them.
  const inside = rowsUnder(
    rows.filter((r) => r.kind === "text" || r.kind === "list"),
    key,
  ).sort(
    (a, b) =>
      Number(a.kind === "text") - Number(b.kind === "text") ||
      a.key.length - b.key.length,
  );
  return Object.fromEntries(
    routing.locales.map((l) => {
      let list = stored?.[l] ?? (getAt(CATALOGUE[l], key) as unknown[]);
      for (const t of inside) {
        const v = (t.value as Record<string, unknown>)[l];
        if (v) list = setAt(list, t.key.slice(key.length + 1), v);
      }
      return [l, list];
    }),
  ) as Record<Locale, unknown[]>;
}

/** Every locale's copy of a list, as it reads in the editor now. */
export async function getListValues(key: string) {
  return listValues((await editorRows()).rows, key);
}

export type PhotoView = {
  slot: string;
  group: string;
  label: string;
  src: string;
  original: string;
  unpublished: boolean;
};

function photoView(
  slot: string,
  rows: SiteContentRow[],
  draftKeys: Set<string>,
): PhotoView | null {
  if (!isSiteImageSlot(slot)) return null;
  const def = SITE_IMAGES[slot];
  const key = `${IMAGE_KEY_PREFIX}${slot}`;
  const row = rows.find((r) => r.key === key);
  return {
    slot,
    group: def.group,
    label: def.label,
    src: (row?.value as { src: string } | undefined)?.src ?? def.src,
    original: def.src,
    unpublished: draftKeys.has(key),
  };
}

export async function listPhotos(): Promise<PhotoView[]> {
  const { rows, draftKeys } = await editorRows();
  return Object.keys(SITE_IMAGES).flatMap((slot) => {
    const view = photoView(slot, rows, draftKeys);
    return view ? [view] : [];
  });
}

export async function getPhoto(slot: string): Promise<PhotoView | null> {
  const { rows, draftKeys } = await editorRows();
  return photoView(slot, rows, draftKeys);
}

/** The photos that illustrate one catalogue object. */
function photosNear(
  near: string,
  rows: SiteContentRow[],
  draftKeys: Set<string>,
): PhotoView[] {
  return Object.entries<SiteImage>(SITE_IMAGES).flatMap(([slot, def]) => {
    if (def.near !== near) return [];
    const view = photoView(slot, rows, draftKeys);
    return view ? [view] : [];
  });
}

/** A selected text's component: everything that edits together with it. */
export type ComponentView = {
  key: string;
  title: string;
  /** The texts and links of the object it sits in, in catalogue order. */
  fields: TextEntry[];
  /** Set when it sits in a list that can grow: the list form takes over. */
  list: { key: string; index: number | null; where: string } | null;
  photos: PhotoView[];
};

const parentOf = (key: string) => key.slice(0, key.lastIndexOf("."));

export async function getComponent(key: string): Promise<ComponentView | null> {
  const { rows, draftKeys } = await editorRows();
  const entries = listContentEntries(rows, draftKeys);
  const entry = entries.find((e) => e.key === key);
  if (!entry) return null;

  const listKey = entry.kind === "list" ? entry.key : entry.listKey;
  if (listKey) {
    const segment = key.slice(listKey.length + 1).split(".")[0];
    const index = /^\d+$/.test(segment) ? Number(segment) : null;
    return {
      key,
      title: whereOf(listKey) || humanize(listKey),
      fields: [],
      list: { key: listKey, index, where: whereOf(listKey) },
      photos:
        index === null
          ? []
          : photosNear(`${listKey}.${index}`, rows, draftKeys),
    };
  }

  const parent = parentOf(key);
  return {
    key,
    title: whereOf(parent) || humanize(parent),
    fields: entries.filter(
      (e): e is TextEntry => e.kind === "text" && parentOf(e.key) === parent,
    ),
    list: null,
    photos: photosNear(parent, rows, draftKeys),
  };
}

/** A page's sections, in the order and state the preview shows. */
export async function getSections(
  pageId: string,
): Promise<ResolvedSection[] | null> {
  const defs = pageById(pageId)?.sections;
  if (!defs) return null;
  const { rows } = await editorRows();
  const stored = rows.find((r) => r.key === sectionsKey(pageId))?.value as
    | SectionSetting[]
    | undefined;
  return resolveSections(defs, stored);
}

export async function getEditorCompany(): Promise<CompanyDetails> {
  const { rows } = await editorRows();
  return (
    (rows.find((r) => r.key === COMPANY_KEY)?.value as
      | CompanyDetails
      | undefined) ?? DEFAULT_COMPANY
  );
}

export { groupOf };
