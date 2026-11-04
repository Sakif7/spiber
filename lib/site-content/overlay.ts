import { connectToDatabase, isDbConfigured } from "@/lib/db/connect";
import { SiteContent } from "@/lib/models/siteContent";
import { logger } from "@/lib/log";
import { applyRows, type SiteContentRow, type SiteMessages } from "./apply";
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
  marked: Record<string, SiteMessages>;
};

declare global {
  var __siteContent: Cache | undefined;
  var __siteContentLoad: Promise<Cache> | undefined;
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
  const cache: Cache = { at: Date.now(), rows, merged: {}, marked: {} };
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
}

/** One locale's catalogue with the edits applied, marked in edit mode. */
export async function siteMessages(
  locale: string,
  base: Record<string, unknown>,
  editing: boolean,
): Promise<SiteMessages> {
  const cache = await current();
  const merged = (cache.merged[locale] ??= applyRows(base, cache.rows, locale));
  if (!editing) return merged;
  return (cache.marked[locale] ??= markMessages(merged));
}
