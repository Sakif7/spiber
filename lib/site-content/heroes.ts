import { isSiteImageSlot, type SiteImageSlot } from "./images";
import { getSiteImage } from "./site-data";

/** Page-header photos that take more than one slot. Server components only. */

export const MEDTRADE_CAROUSEL: SiteImageSlot[] = [
  "medtrade.carousel.1",
  "medtrade.carousel.2",
  "medtrade.carousel.3",
  "medtrade.carousel.4",
];

export const KART_CAROUSEL: SiteImageSlot[] = [
  "kart.carousel.1",
  "kart.carousel.2",
  "kart.carousel.3",
  "kart.carousel.4",
];

export function medtradeCarousel(): Promise<string[]> {
  return Promise.all(MEDTRADE_CAROUSEL.map((slot) => getSiteImage(slot)));
}

export function kartCarousel(): Promise<string[]> {
  return Promise.all(KART_CAROUSEL.map((slot) => getSiteImage(slot)));
}

/** The slot a category's header photo comes from; none when it has its own. */
function categorySlot(
  own: string | null | undefined,
  slot: string,
  fallback: SiteImageSlot,
): SiteImageSlot | undefined {
  if (own) return undefined;
  return isSiteImageSlot(slot) ? slot : fallback;
}

/** A category's own photo, then the photo named for its slug, then the default. */
async function categoryHero(
  own: string | null | undefined,
  slot: string,
  fallback: SiteImageSlot,
): Promise<string> {
  return own || getSiteImage(categorySlot(own, slot, fallback) ?? fallback);
}

export function medtradeCategoryHero(
  slug: string,
  own?: string | null,
): Promise<string> {
  return categoryHero(own, `medtrade.category.${slug}`, "medtrade.hero");
}

export function medtradeCategorySlot(slug: string, own?: string | null) {
  return categorySlot(own, `medtrade.category.${slug}`, "medtrade.hero");
}

export function kartCategoryHero(
  slug: string,
  own?: string | null,
): Promise<string> {
  return categoryHero(own, `kart.category.${slug}`, "kart.hero");
}

export function kartCategorySlot(slug: string, own?: string | null) {
  return categorySlot(own, `kart.category.${slug}`, "kart.hero");
}
