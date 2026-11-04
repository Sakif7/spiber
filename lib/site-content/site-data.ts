import { getMessages } from "next-intl/server";
import type { SiteData, SiteMessages } from "./apply";
import { DEFAULT_COMPANY, type CompanyDetails } from "./company";
import { SITE_IMAGES, type SiteImageSlot } from "./images";

/** The edited photos and company details, for async server components. */
async function siteData(): Promise<SiteData | undefined> {
  return ((await getMessages()) as SiteMessages).__site;
}

export async function getSiteImage(slot: SiteImageSlot): Promise<string> {
  const images = (await siteData())?.images;
  return images?.find((i) => i.slot === slot)?.src ?? SITE_IMAGES[slot].src;
}

export async function getCompany(): Promise<CompanyDetails> {
  return (await siteData())?.company ?? DEFAULT_COMPANY;
}

export async function getStoredHomeSections() {
  return (await siteData())?.homeSections;
}

/** Every photo slot as it stands now, for click-to-edit to match against. */
export async function overlayImages() {
  const stored = (await siteData())?.images ?? [];
  return Object.entries(SITE_IMAGES).map(([slot, def]) => ({
    slot,
    label: `${def.group} › ${def.label}`,
    src: stored.find((i) => i.slot === slot)?.src ?? def.src,
    original: def.src,
  }));
}
