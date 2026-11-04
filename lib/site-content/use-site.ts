import { useMessages } from "next-intl";
import type { SiteMessages } from "./apply";
import { DEFAULT_COMPANY, type CompanyDetails } from "./company";
import { SITE_IMAGES, type SiteImageSlot } from "./images";

/**
 * The edited photos and company details, for any non-async component. They
 * travel with the message catalogue (`i18n/request.ts`), which already reaches
 * every server and client component. An async server component uses
 * `site-data.ts` instead.
 */
export function useSiteImage(slot: SiteImageSlot): string {
  const site = (useMessages() as SiteMessages).__site;
  return (
    site?.images?.find((i) => i.slot === slot)?.src ?? SITE_IMAGES[slot].src
  );
}

export function useCompany(): CompanyDetails {
  return (useMessages() as SiteMessages).__site?.company ?? DEFAULT_COMPANY;
}
