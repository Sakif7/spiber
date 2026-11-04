import { ACCOUNT_PAGES } from "./account";
import { COMMERCE_PAGES } from "./commerce";
import { COMPANY_PAGES } from "./company";
import { HOME_PAGES } from "./home";
import { SERVICES_PAGES } from "./services";
import { TOURISM_PAGES } from "./tourism";
import { pathMatches, type SitePage } from "./types";

export * from "./types";

/** Every public page, in the order the page picker shows them. */
export const SITE_PAGES: SitePage[] = [
  ...HOME_PAGES,
  ...COMPANY_PAGES,
  ...COMMERCE_PAGES,
  ...SERVICES_PAGES,
  ...TOURISM_PAGES,
  ...ACCOUNT_PAGES,
];

export function pageById(id: string): SitePage | undefined {
  return SITE_PAGES.find((p) => p.id === id);
}

/** The page a real path is, preferring an exact one over a pattern. */
export function pageForPath(path: string): SitePage | undefined {
  return (
    SITE_PAGES.find((p) => p.path === path) ??
    SITE_PAGES.find((p) => pathMatches(p.path, path))
  );
}
