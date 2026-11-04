import { connectToDatabase, isDbConfigured } from "@/lib/db/connect";
import { SiteContent, SiteContentDraft } from "@/lib/models/siteContent";
import { logger } from "@/lib/log";
import {
  applyRows,
  withDrafts,
  type SiteContentRow,
  type SiteMessages,
} from "./apply";
import { markMessages } from "./stega";

/**
 * The website's edits, in memory, so a page render never waits on the database
 * for them. On `globalThis` for the same reason as the Mongoose connection: a
 * route handler and a page are separate bundles, and a save in one has to reach
 * the other.
 */
type Cache = {
  at: number;
  rows: SiteContentRow[];
  merged: Record<string, SiteMessages>;
};

/** The same, with drafts laid over: only the editor's preview ever reads this. */
type PreviewCache = {
  at: number;
  rows: SiteContentRow[];
  marked: Record<string, SiteMessages>;
};

declare global {
  var __siteContent: Cache | undefined;
  var __siteContentLoad: Promise<Cache> | undefined;
  var __sitePreview: PreviewCache | undefined;
}

/** Whether a load started before the latest write, and so must not be kept. */
function generation(): number {
  return (globalThis as { __siteContentGen?: number }).__siteContentGen ?? 0;
}

/** A second container, if there ever is one, catches up within this. */
const TTL_MS = 30_000;

async function load(lastGood: SiteContentRow[]): Promise<Cache> {
  const startedAt = generation();
  let rows = lastGood;
  // `next build` has no database to reach and renders nothing that needs this.
  if (isDbConfigured() && process.env.NEXT_PHASE !== "phase-production-build") {
    try {
      await connectToDatabase();
      rows = await SiteContent.find({}, { key: 1, kind: 1, value: 1 })
        .lean<SiteContentRow[]>()
        .exec();
    } catch (e) {
      // The site keeps working on the last good copy, or on what shipped.
      logger.warn("site content: read failed", e);
    }
  }
  const cache: Cache = { at: Date.now(), rows, merged: {} };
  if (startedAt === generation()) globalThis.__siteContent = cache;
  return cache;
}

async function current(): Promise<Cache> {
  const cache = globalThis.__siteContent;
  if (cache && Date.now() - cache.at < TTL_MS) return cache;
  const loading = (globalThis.__siteContentLoad ??= load(
    cache?.rows ?? [],
  ).finally(() => {
    if (globalThis.__siteContentLoad === loading) {
      globalThis.__siteContentLoad = undefined;
    }
  }));
  // A stale copy serves while the refresh runs; only a cold start waits.
  return cache ?? loading;
}

/** Called after every write. The next read goes to the database. */
export function invalidateSiteContent(): void {
  const g = globalThis as { __siteContentGen?: number };
  g.__siteContentGen = generation() + 1;
  globalThis.__siteContent = undefined;
  globalThis.__siteContentLoad = undefined;
  invalidateSitePreview();
}

function previewGeneration(): number {
  return (globalThis as { __sitePreviewGen?: number }).__sitePreviewGen ?? 0;
}

/** Called after every draft write: visitors' copy is untouched by these. */
export function invalidateSitePreview(): void {
  const g = globalThis as { __sitePreviewGen?: number };
  g.__sitePreviewGen = previewGeneration() + 1;
  globalThis.__sitePreview = undefined;
}

const PREVIEW_TTL_MS = 5_000;

async function preview(): Promise<PreviewCache> {
  const cache = globalThis.__sitePreview;
  if (cache && Date.now() - cache.at < PREVIEW_TTL_MS) return cache;
  const startedAt = previewGeneration();
  const published = (await current()).rows;
  await connectToDatabase();
  const drafts = await SiteContentDraft.find({}, { key: 1, kind: 1, value: 1 })
    .lean<SiteContentRow[]>()
    .exec();
  const next: PreviewCache = {
    at: Date.now(),
    rows: withDrafts(published, drafts),
    marked: {},
  };
  if (startedAt === previewGeneration()) globalThis.__sitePreview = next;
  return next;
}

/**
 * One locale's catalogue with the edits applied. A visitor gets the published
 * ones; the editor's preview gets its drafts too, and every text marked with
 * where it came from.
 */
export async function siteMessages(
  locale: string,
  base: Record<string, unknown>,
  editing: boolean,
): Promise<SiteMessages> {
  if (editing) {
    const cache = await preview();
    return (cache.marked[locale] ??= markMessages(
      applyRows(base, cache.rows, locale),
    ));
  }
  const cache = await current();
  return (cache.merged[locale] ??= applyRows(base, cache.rows, locale));
}

/** The rows behind a render, for what is read on the server only. */
export async function siteRows(editing: boolean): Promise<SiteContentRow[]> {
  return editing ? (await preview()).rows : (await current()).rows;
}
