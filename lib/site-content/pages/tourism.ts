import type { RecordsLink, ResizableList, SectionDef, SitePage } from "./types";

const DOCTORS: RecordsLink = {
  label: "Doctors",
  href: "/admin/tourism/doctors",
};
const HOSPITALS: RecordsLink = {
  label: "Hospitals",
  href: "/admin/tourism/hospitals",
};
const DESTINATIONS: RecordsLink = {
  label: "Destinations",
  href: "/admin/tourism/destinations",
};
const PACKAGES: RecordsLink = {
  label: "Packages",
  href: "/admin/tourism/packages",
};
const TESTIMONIALS: RecordsLink = {
  label: "Testimonials",
  href: "/admin/testimonials",
};

const HEADER: SectionDef = { id: "header", label: "Page header", locked: true };
const TABS: SectionDef = { id: "tabs", label: "Tourism tabs", locked: true };

/** Header and tabs, then the listing the page exists for. */
function listingSections(label: string, records: RecordsLink): SectionDef[] {
  return [HEADER, TABS, { id: "list", label, locked: true, records }];
}

const group = "Tourism";

/** Tourism. */
export const TOURISM_PAGES: SitePage[] = [
  {
    id: "tourism",
    label: "Overview",
    group,
    path: "/tourism",
    sections: [
      { id: "hero", label: "Hero", locked: true },
      TABS,
      { id: "services", label: "What we do" },
      {
        id: "destinations",
        label: "Featured destinations",
        records: DESTINATIONS,
      },
      { id: "treatments", label: "Popular treatments" },
      { id: "steps", label: "How it works" },
      { id: "support", label: "Travel and hospitality support" },
      { id: "why", label: "Why choose us" },
      { id: "consult", label: "Request a consultation" },
      { id: "stories", label: "Patient stories", records: TESTIMONIALS },
    ],
  },
  {
    id: "tourism/medical-tourism",
    label: "Medical tourism",
    group,
    path: "/tourism/medical-tourism",
    sections: [
      HEADER,
      TABS,
      { id: "destinations", label: "Destinations", records: DESTINATIONS },
      { id: "packages", label: "Packages", records: PACKAGES },
      { id: "cta", label: "Call to action" },
    ],
  },
  {
    id: "tourism/destinations",
    label: "Destinations",
    group,
    path: "/tourism/destinations",
    records: DESTINATIONS,
    sections: listingSections("Destinations", DESTINATIONS),
  },
  {
    id: "tourism/destination/:slug",
    label: "A destination",
    group,
    path: "/tourism/destination/:slug",
    sample: "destination",
    records: DESTINATIONS,
  },
  {
    id: "tourism/hospitals",
    label: "Hospitals",
    group,
    path: "/tourism/hospitals",
    records: HOSPITALS,
    sections: listingSections("Hospitals", HOSPITALS),
  },
  {
    id: "tourism/hospital/:slug",
    label: "A hospital",
    group,
    path: "/tourism/hospital/:slug",
    sample: "hospital",
    records: HOSPITALS,
  },
  {
    id: "tourism/doctors",
    label: "Doctors",
    group,
    path: "/tourism/doctors",
    records: DOCTORS,
    sections: listingSections("Doctors", DOCTORS),
  },
  {
    id: "tourism/doctor/:slug",
    label: "A doctor",
    group,
    path: "/tourism/doctor/:slug",
    sample: "doctor",
    records: DOCTORS,
  },
  {
    id: "tourism/packages",
    label: "Packages",
    group,
    path: "/tourism/packages",
    records: PACKAGES,
    sections: listingSections("Packages", PACKAGES),
  },
  {
    id: "tourism/package/:slug",
    label: "A package",
    group,
    path: "/tourism/package/:slug",
    sample: "tourismPackage",
    records: PACKAGES,
  },
  {
    id: "tourism/request-consultation",
    label: "Request a consultation",
    group,
    path: "/tourism/request-consultation",
  },
  {
    id: "tourism/telemedicine",
    label: "Telemedicine",
    group,
    path: "/tourism/telemedicine",
  },
  {
    id: "tourism/air-tickets",
    label: "Air tickets",
    group,
    path: "/tourism/air-tickets",
  },
  {
    id: "tourism/hotels",
    label: "Hotels",
    group,
    path: "/tourism/hotels",
  },
  {
    id: "tourism/visa",
    label: "Visa assistance",
    group,
    path: "/tourism/visa",
  },
  {
    id: "tourism/partner",
    label: "Partner with us",
    group,
    path: "/tourism/partner",
  },
  {
    id: "tourism/case-lookup",
    label: "Track your case",
    group,
    path: "/tourism/case-lookup",
  },
];

export const TOURISM_LISTS: ResizableList[] = [
  {
    path: "tourism.services.items",
    item: { title: "", lede: "", items: [""], href: "", icon: "" },
  },
  { path: "tourism.services.items.*.items", item: "" },
  {
    path: "tourism.treatments.items",
    item: { title: "", desc: "", href: "", icon: "" },
  },
  { path: "tourism.steps.items", item: { title: "", desc: "", icon: "" } },
  { path: "tourism.support.items", item: { label: "", icon: "" } },
  { path: "tourism.whyChoose.points", item: "" },
];
