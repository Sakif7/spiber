import type { RecordsLink } from "./pages/types";

/**
 * The lists behind the site's menus, for the Site tab of the editor. Each is a
 * resizable list in `catalogue.ts`.
 */
export const HEADER_LISTS: readonly { key: string; title: string }[] = [
  { key: "nav.mainMenu", title: "Main menu" },
  { key: "nav.productsMenu", title: "Products & Solutions drawer" },
  { key: "nav.servicesMenu", title: "Services drawer" },
  { key: "nav.companyMenu", title: "Company drawer" },
];

export const FOOTER_LISTS: readonly { key: string; title: string }[] = [
  { key: "footer.nav", title: "Link columns" },
  { key: "footer.legal", title: "Small print" },
];

/**
 * Where a menu entry goes. An entry saved before its address was typed links
 * nowhere: an empty `href` would point at the page it is on, and mark every tab
 * and menu item active.
 */
export function menuHref(href: string | undefined): string {
  return href?.trim() || "#";
}

/** Where the rows the drawers draw from the database are edited. */
export const MENU_RECORDS = {
  medtradeCategories: {
    label: "Medtrade categories",
    href: "/admin/categories",
  },
  medtradeProducts: { label: "Medtrade products", href: "/admin/products" },
  brands: { label: "Brands", href: "/admin/brands" },
  kartCategories: {
    label: "Spiber Kart categories",
    href: "/admin/marketplace/categories",
  },
  kartProducts: {
    label: "Spiber Kart products",
    href: "/admin/marketplace/products",
  },
  software: { label: "Software products", href: "/admin/software-products" },
} as const satisfies Record<string, RecordsLink>;
