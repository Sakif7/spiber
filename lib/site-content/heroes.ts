import { isSiteImageSlot, type SiteImageSlot } from "./images";
import { getSiteImage } from "./site-data";

/** Page-header photos that take more than one slot. Server components only. */

const MEDTRADE_CAROUSEL: SiteImageSlot[] = [
  "medtrade.carousel.1",
  "medtrade.carousel.2",
  "medtrade.carousel.3",
  "medtrade.carousel.4",
];

const KART_CAROUSEL: SiteImageSlot[] = [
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

/** A category's own photo, then the photo named for its slug, then the default. */
async function categoryHero(
  own: string | null | undefined,
  slot: string,
  fallback: SiteImageSlot,
): Promise<string> {
  if (own) return own;
  return getSiteImage(isSiteImageSlot(slot) ? slot : fallback);
}

export function medtradeCategoryHero(
  slug: string,
  own?: string | null,
): Promise<string> {
  return categoryHero(own, `medtrade.category.${slug}`, "medtrade.hero");
}

export function kartCategoryHero(
  slug: string,
  own?: string | null,
): Promise<string> {
  return categoryHero(own, `kart.category.${slug}`, "kart.hero");
}
