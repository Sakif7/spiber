import { isUnder } from "./paths";

/**
 * What Company › Website offers for editing, and how it reads to a person.
 * Client-safe: no DB and no message import, so the forms can use it too.
 */

/** The filter on the Text list. First match wins, longest prefix first. */
export const CONTENT_GROUPS: { id: string; label: string; match: string[] }[] =
  [
    { id: "home", label: "Home page", match: ["home"] },
    {
      id: "menus",
      label: "Header and menus",
      match: ["nav", "utilityBar", "sectionTabs", "hubs"],
    },
    { id: "footer", label: "Footer", match: ["footer"] },
    {
      id: "company",
      label: "Company pages",
      match: [
        "about",
        "philosophy",
        "vision2040",
        "career",
        "events",
        "gallery",
        "blog",
        "pages.about",
        "pages.corporatePhilosophy",
        "pages.vision2040",
        "pages.career",
        "pages.gallery",
        "pages.events",
        "pages.team",
        "pages.guide",
      ],
    },
    { id: "contact", label: "Contact", match: ["contact"] },
    {
      id: "legal",
      label: "Legal pages",
      match: [
        "pages.privacy",
        "pages.terms",
        "pages.refundShipping",
        "returns",
      ],
    },
    { id: "medtrade", label: "Medtrade", match: ["quotation", "credit"] },
    {
      id: "kart",
      label: "Spiber Kart",
      match: ["marketplace", "productRequest", "becomeSeller", "reviews"],
    },
    {
      id: "shop",
      label: "Cart and checkout",
      match: ["shop", "invoice", "payments"],
    },
    { id: "digihealth", label: "Digihealth", match: ["systems"] },
    { id: "academy", label: "MedAcademy", match: ["academy"] },
    { id: "tourism", label: "Tourism", match: ["tourism"] },
    { id: "account", label: "Sign-in and account", match: ["auth", "account"] },
    {
      id: "general",
      label: "Everything else",
      match: ["common", "meta", "search", "chat", "notFound", "comingSoon"],
    },
  ];

/** Which filter a catalogue path belongs to. */
export function groupOf(key: string): string {
  let best: { id: string; len: number } | null = null;
  for (const g of CONTENT_GROUPS) {
    for (const m of g.match) {
      if (isUnder(key, m) && (!best || m.length > best.len)) {
        best = { id: g.id, len: m.length };
      }
    }
  }
  return best?.id ?? "general";
}

/**
 * Catalogue entries nothing on the site reads (an inventory of 2026-11-04 found
 * no reader for these), or that are only for the admin. Offering them would give
 * someone a field that changes nothing.
 */
const HIDDEN_PREFIXES = [
  "admin",
  "home.capitalEquipment.items",
  "home.businessSegments",
  "marketplace.landing",
  "marketplace.heroSection",
  "marketplace.trust",
  "marketplace.valueProps",
  "localeSwitcher",
  "common.brand",
  "pages.contact",
  // A missing record 404s before these are read.
  "tourism.recordFallback",
];

/** Identifiers inside a list item: code reads these, people do not. */
const HIDDEN_FIELDS = new Set(["key", "id"]);

export function isHiddenKey(key: string): boolean {
  if (HIDDEN_PREFIXES.some((p) => isUnder(key, p))) return true;
  return HIDDEN_FIELDS.has(key.slice(key.lastIndexOf(".") + 1));
}

/** The last segment is what kind of value this is: an address is not prose. */
export function isHrefKey(key: string): boolean {
  return key.slice(key.lastIndexOf(".") + 1) === "href";
}

type EmptyItem = string | { [field: string]: EmptyItem | EmptyItem[] };

/**
 * Lists a person may add to and remove from. Everything else is edit-in-place:
 * those arrays are read by position next to something in code (an icon, a photo,
 * a link), so a new entry would be ignored and a removed one would crash the
 * page. Each entry was checked against its component on 2026-11-04.
 *
 * `*` stands for one path segment. `item` is what a new entry starts as; a list
 * that already has entries could infer it, an empty one cannot.
 */
export const RESIZABLE_LISTS: { path: string; item: EmptyItem }[] = [
  { path: "home.hero.tiles.*.chips", item: { label: "", href: "" } },
  { path: "home.hero.partners", item: "" },
  { path: "home.stats.partners", item: "" },
  {
    path: "home.skillDevelopment.tabs",
    item: {
      name: "",
      heading: "",
      duration: "",
      seats: "",
      placeholder: "",
      bullets: [""],
    },
  },
  { path: "home.skillDevelopment.tabs.*.bullets", item: "" },
  { path: "home.skillDevelopment.emptyPoints", item: "" },
  { path: "home.csr.pillars", item: { title: "", body: "" } },
  { path: "about.encounter.points", item: "" },
  { path: "about.message.slides.*.paragraphs", item: "" },
  { path: "philosophy.pillars.items", item: { key: "", label: "", body: "" } },
  { path: "philosophy.values.items", item: { key: "", name: "", body: "" } },
  { path: "vision2040.intro.paragraphs", item: "" },
  { path: "vision2040.compass.items", item: { key: "", title: "", body: "" } },
  { path: "vision2040.transformations.items", item: { title: "", body: "" } },
  { path: "career.hiring.steps", item: { title: "", body: "" } },
  { path: "footer.nav.*.links", item: { label: "", href: "" } },
  { path: "footer.nav.*.sections.*.links", item: { label: "", href: "" } },
  {
    path: "pages.privacy.sections",
    item: { id: "", heading: "", paragraphs: [""] },
  },
  { path: "pages.privacy.sections.*.paragraphs", item: "" },
  { path: "pages.privacy.sections.*.items", item: "" },
  { path: "pages.privacy.sections.*.links", item: { label: "", href: "" } },
  {
    path: "pages.terms.sections",
    item: { id: "", heading: "", paragraphs: [""] },
  },
  { path: "pages.terms.sections.*.paragraphs", item: "" },
  {
    path: "pages.refundShipping.sections",
    item: { id: "", heading: "", paragraphs: [""] },
  },
  { path: "pages.refundShipping.sections.*.paragraphs", item: "" },
  { path: "chat.starters", item: "" },
  { path: "tourism.services.*.items", item: "" },
];

function matches(pattern: string, path: string): boolean {
  const a = pattern.split(".");
  const b = path.split(".");
  return a.length === b.length && a.every((p, i) => p === "*" || p === b[i]);
}

export function resizableList(path: string) {
  return RESIZABLE_LISTS.find((l) => matches(l.path, path)) ?? null;
}

/**
 * The outermost resizable list holding this path, if any: the list's own editor
 * covers everything nested in it.
 */
export function enclosingList(key: string): string | null {
  const parts = key.split(".");
  for (let n = 1; n <= parts.length; n++) {
    const path = parts.slice(0, n).join(".");
    if (resizableList(path)) return path;
  }
  return null;
}

/** "skillDevelopment" → "Skill development"; "vision2040" → "Vision 2040". */
export function humanize(segment: string): string {
  const words = segment
    .replace(/([a-z])([A-Z0-9])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Where a path is, in words: "Skill development › Tabs › 2 › Name". */
export function whereOf(key: string): string {
  return key
    .split(".")
    .slice(1)
    .map((p) => (/^\d+$/.test(p) ? String(Number(p) + 1) : humanize(p)))
    .join(" › ");
}
