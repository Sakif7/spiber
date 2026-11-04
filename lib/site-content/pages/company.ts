import type { RecordsLink, ResizableList, SitePage } from "./types";

const JOBS: RecordsLink = { label: "Jobs", href: "/admin/career" };
const EVENTS: RecordsLink = { label: "Events", href: "/admin/events" };
const ALBUMS: RecordsLink = { label: "Gallery albums", href: "/admin/gallery" };
const POSTS: RecordsLink = { label: "Blog posts", href: "/admin/blog/posts" };
const TAXONOMY: RecordsLink = {
  label: "Blog categories and tags",
  href: "/admin/blog/taxonomy",
};

/** About, team, philosophy, vision, career, events, gallery, contact, legal, guide, blog. */
export const COMPANY_PAGES: SitePage[] = [
  {
    id: "company/about",
    label: "About",
    group: "Company",
    path: "/company/about",
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "passion", label: "A passion for healthcare" },
      { id: "stats", label: "Impact figures" },
      { id: "encounter", label: "Experience" },
      { id: "message", label: "Leadership message" },
      { id: "cta", label: "Call to action" },
    ],
  },
  {
    id: "company/team",
    label: "Managing body",
    group: "Company",
    path: "/company/team",
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "team", label: "Managing body", locked: true },
    ],
  },
  {
    id: "company/corporate-philosophy",
    label: "Corporate philosophy",
    group: "Company",
    path: "/company/corporate-philosophy",
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "intro", label: "Management philosophy" },
      { id: "pillars", label: "Vision, mission and motto" },
      { id: "values", label: "Core values" },
      { id: "cta", label: "Call to action" },
    ],
  },
  {
    id: "company/vision-2040",
    label: "Vision 2040",
    group: "Company",
    path: "/company/vision-2040",
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "intro", label: "Introduction" },
      { id: "compass", label: "Value creation compass" },
      { id: "transformations", label: "Four transformations" },
      { id: "cta", label: "Call to action" },
    ],
  },
  {
    id: "company/career",
    label: "Careers",
    group: "Company",
    path: "/company/career",
    records: JOBS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "jobs", label: "Open roles", locked: true, records: JOBS },
    ],
  },
  {
    id: "company/career/:slug",
    label: "A job",
    group: "Company",
    path: "/company/career/:slug",
    sample: "career",
    records: JOBS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: JOBS },
      { id: "details", label: "Job details", locked: true, records: JOBS },
      // The Apply button in the details lands on this form.
      { id: "apply", label: "Application form", locked: true },
      { id: "related", label: "Related jobs", records: JOBS },
    ],
  },
  {
    id: "company/events",
    label: "Events",
    group: "Company",
    path: "/company/events",
    records: EVENTS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "events", label: "Events", locked: true, records: EVENTS },
    ],
  },
  {
    id: "company/events/:slug",
    label: "An event",
    group: "Company",
    path: "/company/events/:slug",
    sample: "event",
    records: EVENTS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: EVENTS },
      { id: "details", label: "Event details", locked: true, records: EVENTS },
    ],
  },
  {
    id: "company/gallery",
    label: "Gallery",
    group: "Company",
    path: "/company/gallery",
    records: ALBUMS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "tabs", label: "Company tabs", locked: true },
      { id: "albums", label: "Albums", locked: true, records: ALBUMS },
    ],
  },
  {
    id: "company/gallery/:slug",
    label: "A gallery album",
    group: "Company",
    path: "/company/gallery/:slug",
    sample: "gallery",
    records: ALBUMS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: ALBUMS },
      { id: "photos", label: "Photos", locked: true, records: ALBUMS },
    ],
  },
  {
    id: "contact",
    label: "Contact",
    group: "Company",
    path: "/contact",
    sections: [
      { id: "hero", label: "Page header", locked: true },
      { id: "form", label: "Contact form and locations", locked: true },
      { id: "quick", label: "Quick ways to reach us" },
    ],
  },
  {
    id: "blog",
    label: "Blog",
    group: "Company",
    path: "/blog",
    records: POSTS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "posts", label: "Articles", locked: true, records: POSTS },
    ],
  },
  {
    id: "blog/:slug",
    label: "A blog post",
    group: "Company",
    path: "/blog/:slug",
    sample: "blogPost",
    records: POSTS,
    sections: [
      { id: "post", label: "The article", locked: true, records: POSTS },
      { id: "related", label: "Related articles", records: POSTS },
    ],
  },
  {
    id: "blog/category/:slug",
    label: "A blog category",
    group: "Company",
    path: "/blog/category/:slug",
    sample: "blogCategory",
    records: POSTS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: TAXONOMY },
      { id: "posts", label: "Articles", locked: true, records: POSTS },
    ],
  },
  {
    id: "blog/tag/:slug",
    label: "A blog tag",
    group: "Company",
    path: "/blog/tag/:slug",
    sample: "blogTag",
    records: POSTS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: TAXONOMY },
      { id: "posts", label: "Articles", locked: true, records: POSTS },
    ],
  },
  {
    id: "guide",
    label: "User guide",
    group: "Other pages",
    path: "/guide",
  },
  {
    id: "privacy",
    label: "Privacy policy",
    group: "Other pages",
    path: "/privacy",
  },
  {
    id: "terms",
    label: "Terms of service",
    group: "Other pages",
    path: "/terms",
  },
  {
    id: "refund-shipping",
    label: "Refund and shipping",
    group: "Other pages",
    path: "/refund-shipping",
  },
];

export const COMPANY_LISTS: ResizableList[] = [
  { path: "about.passion.pillars", item: { title: "", body: "" } },
  {
    // No `signatureAlt`: only the managing director's letter carries a signature.
    path: "about.message.slides",
    item: {
      key: "",
      eyebrow: "",
      title: "",
      paragraphs: [""],
      name: "",
      role: "",
      company: "",
      imageAlt: "",
    },
  },
  { path: "guide.sections", item: { id: "", title: "", lede: "", blocks: [] } },
  // A new block has no `kind`: a title makes it a table row, otherwise it is a
  // paragraph (`app/[locale]/(site)/guide/page.tsx`).
  { path: "guide.sections.*.blocks", item: { kind: "", title: "", body: "" } },
  { path: "guide.sections.*.blocks.*.steps", item: "" },
  { path: "guide.sections.*.blocks.*.items", item: "" },
];
