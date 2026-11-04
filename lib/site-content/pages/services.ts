import type { RecordsLink, ResizableList, SitePage } from "./types";

const SOFTWARE: RecordsLink = {
  label: "Software products",
  href: "/admin/software-products",
};
const PURCHASES: RecordsLink = {
  label: "Software purchases",
  href: "/admin/software-purchases",
};
const COURSES: RecordsLink = { label: "Courses", href: "/admin/courses" };
const ENROLLMENTS: RecordsLink = {
  label: "Enrollments",
  href: "/admin/enrollments",
};

/** Digihealth, MedAcademy, Health Corner. */
export const SERVICES_PAGES: SitePage[] = [
  // ── Digihealth ─────────────────────────────────────────────────────────
  {
    id: "digihealth",
    label: "Digihealth home",
    group: "Digihealth",
    path: "/digihealth",
    records: SOFTWARE,
    sections: [
      { id: "header", label: "Page header", locked: true },
      // "Coming soon" stands in here until a software product is active.
      { id: "featured", label: "Featured software", records: SOFTWARE },
      { id: "custom", label: "Custom solution band" },
    ],
  },
  {
    id: "digihealth/products",
    label: "All software",
    group: "Digihealth",
    path: "/digihealth/products",
    records: SOFTWARE,
    sections: [
      { id: "header", label: "Page header", locked: true },
      {
        id: "listing",
        label: "Software list",
        locked: true,
        records: SOFTWARE,
      },
    ],
  },
  {
    id: "digihealth/custom",
    label: "Request a custom solution",
    group: "Digihealth",
    path: "/digihealth/custom",
  },
  {
    id: "digihealth/product/:slug",
    label: "A software product",
    group: "Digihealth",
    path: "/digihealth/product/:slug",
    sample: "softwareProduct",
    records: SOFTWARE,
    sections: [
      { id: "main", label: "Product", locked: true, records: SOFTWARE },
      { id: "related", label: "More solutions", records: SOFTWARE },
      // Drawn from what this visitor opened before, kept in their own browser.
      { id: "recentlyViewed", label: "Recently viewed" },
    ],
  },
  {
    id: "digihealth/purchase/:purchaseNumber",
    label: "A software purchase",
    group: "Digihealth",
    path: "/digihealth/purchase/:purchaseNumber",
    sample: "softwarePurchase",
    records: PURCHASES,
    signedIn: true,
  },

  // ── MedAcademy ─────────────────────────────────────────────────────────
  {
    id: "medacademy",
    label: "MedAcademy home",
    group: "MedAcademy",
    path: "/medacademy",
    records: COURSES,
    sections: [
      { id: "header", label: "Page header", locked: true },
      // "Coming soon" stands in here until a course is published.
      { id: "featured", label: "Featured courses", records: COURSES },
    ],
  },
  {
    id: "medacademy/courses",
    label: "All courses",
    group: "MedAcademy",
    path: "/medacademy/courses",
    records: COURSES,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "listing", label: "Course list", locked: true, records: COURSES },
    ],
  },
  {
    id: "medacademy/course/:slug",
    label: "A course",
    group: "MedAcademy",
    path: "/medacademy/course/:slug",
    sample: "course",
    records: COURSES,
    sections: [
      { id: "hero", label: "Course header", locked: true, records: COURSES },
      {
        id: "content",
        label: "Overview and curriculum",
        locked: true,
        records: COURSES,
      },
      { id: "related", label: "More courses", records: COURSES },
      // Drawn from what this visitor opened before, kept in their own browser.
      { id: "recentlyViewed", label: "Recently viewed" },
    ],
  },
  {
    id: "medacademy/course/:slug/learn/:lessonId",
    label: "A lesson",
    group: "MedAcademy",
    path: "/medacademy/course/:slug/learn/:lessonId",
    sample: "lesson",
    records: COURSES,
  },
  {
    id: "medacademy/enrollment/:number",
    label: "An enrollment",
    group: "MedAcademy",
    path: "/medacademy/enrollment/:number",
    sample: "enrollment",
    records: ENROLLMENTS,
    signedIn: true,
  },
  {
    id: "medacademy/certificate/:id",
    label: "A certificate",
    group: "MedAcademy",
    path: "/medacademy/certificate/:id",
    sample: "certificate",
    records: ENROLLMENTS,
    signedIn: true,
  },

  // ── Health Corner ──────────────────────────────────────────────────────
  {
    // The id is the division `DivisionHub` is given: it lays the sections out.
    id: "health-corner",
    label: "Health Corner",
    group: "Health Corner",
    path: "/health-corner",
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "comingSoon", label: "Coming soon" },
    ],
  },
];

/**
 * Nothing to add to here: these pages' repeating rows are software, courses and
 * lessons, which are records, and their filters are fixed by the code that reads them.
 */
export const SERVICES_LISTS: ResizableList[] = [];
