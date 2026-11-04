import { getAt, setAt } from "./paths";
import type { CompanyDetails } from "./company";
import type { HomeSectionSetting } from "./home-sections";
import type { SiteImageSlot } from "./images";

/** What an edit stored, in the same shape as the `site_content` collection. */
export type SiteContentRow = {
  key: string;
  kind: "text" | "list" | "image" | "data";
  value: unknown;
};

/** The edited values that are not catalogue text, carried beside the text. */
export type SiteData = {
  /** A list, not a map: next-intl refuses dots in keys, and slots have them. */
  images: { slot: SiteImageSlot; src: string }[];
  company?: CompanyDetails;
  homeSections?: HomeSectionSetting[];
};

export type SiteMessages = Record<string, unknown> & { __site?: SiteData };

export const IMAGE_KEY_PREFIX = "image:";
export const COMPANY_KEY = "data:company";
export const HOME_SECTIONS_KEY = "data:homeSections";

/**
 * Lay the edits over one locale's catalogue. Pure, so it can be tested without a
 * database.
 *
 * Whole lists first, then single texts inside them. An entry only applies where
 * the catalogue still has that shape: a row written before a key was renamed in
 * code is ignored instead of planting something a component cannot read.
 */
export function applyRows(
  base: Record<string, unknown>,
  rows: SiteContentRow[],
  locale: string,
): SiteMessages {
  let out = base;

  const lists = rows
    .filter((r) => r.kind === "list")
    .sort((a, b) => a.key.length - b.key.length);
  for (const row of lists) {
    const next = (row.value as Record<string, unknown>)[locale];
    if (Array.isArray(next) && Array.isArray(getAt(out, row.key))) {
      out = setAt(out, row.key, next);
    }
  }

  for (const row of rows) {
    if (row.kind !== "text") continue;
    const next = (row.value as Record<string, unknown>)[locale];
    if (typeof next === "string" && typeof getAt(out, row.key) === "string") {
      out = setAt(out, row.key, next);
    }
  }

  const site: SiteData = { images: [] };
  for (const row of rows) {
    if (row.kind === "image" && row.key.startsWith(IMAGE_KEY_PREFIX)) {
      site.images.push({
        slot: row.key.slice(IMAGE_KEY_PREFIX.length) as SiteImageSlot,
        src: (row.value as { src: string }).src,
      });
    } else if (row.key === COMPANY_KEY) {
      site.company = row.value as CompanyDetails;
    } else if (row.key === HOME_SECTIONS_KEY) {
      site.homeSections = row.value as HomeSectionSetting[];
    }
  }
  return { ...out, __site: site };
}
