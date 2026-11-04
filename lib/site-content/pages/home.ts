import type { ResizableList, SitePage } from "./types";

/** The home page, and what every page shares: header, footer, top bar. */
export const HOME_LISTS: ResizableList[] = [
  // The header. An entry's `id` chooses the drawer it opens; a new one, with an
  // id nothing knows, is a plain link. See `ResizableHeader`.
  { path: "nav.mainMenu", item: { id: "", label: "", href: "" } },
  {
    path: "nav.productsMenu",
    item: { key: "", title: "", kicker: "", desc: "", href: "" },
  },
  {
    path: "nav.servicesMenu",
    item: { key: "", title: "", kicker: "", desc: "", href: "", links: [] },
  },
  { path: "nav.servicesMenu.*.links", item: { label: "", href: "" } },
  { path: "nav.companyMenu", item: { key: "", title: "", href: "" } },

  // The strips of tabs on the Company and Tourism pages.
  { path: "sectionTabs.company", item: { key: "", label: "", href: "" } },
  { path: "sectionTabs.tourism", item: { key: "", label: "", href: "" } },

  // The footer. A column's link lists are in `catalogue.ts`; this one holds them,
  // so the editor shows them all in it. The small print is its own list.
  { path: "footer.nav", item: { title: "", links: [] } },
  { path: "footer.nav.*.sections", item: { title: "", links: [] } },
  { path: "footer.legal", item: { label: "", href: "" } },

  // The home page.
  { path: "home.hero.taglines", item: { word: "", title: "", line: "" } },
  {
    path: "home.stats.items",
    item: { label: "", sub: "", value: "", suffix: "" },
  },
  {
    path: "home.testimonials.fallback",
    item: { quote: "", name: "", designation: "" },
  },
];

export const HOME_PAGES: SitePage[] = [
  {
    id: "home",
    label: "Home page",
    group: "Main",
    path: "/",
    sections: [
      { id: "hero", label: "Hero", locked: true },
      { id: "pillars", label: "Pillars" },
      { id: "skillDevelopment", label: "Skill development" },
      {
        id: "capitalEquipment",
        label: "Capital equipment",
        records: { label: "Products", href: "/admin/products" },
      },
      { id: "csr", label: "CSR band" },
      { id: "stats", label: "Impact stats" },
      {
        id: "testimonials",
        label: "Testimonials",
        records: { label: "Testimonials", href: "/admin/testimonials" },
      },
      { id: "management", label: "Management body" },
      {
        id: "news",
        label: "Latest news",
        records: { label: "Blog posts", href: "/admin/blog/posts" },
      },
      { id: "cta", label: "Call to action" },
    ],
  },
];
