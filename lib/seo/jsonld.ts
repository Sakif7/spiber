import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/lib/site-config";
import { localePath } from "@/lib/i18n/intl-locale";
import { localize } from "@/lib/schemas/localized";
import { absImage } from "@/lib/seo/metadata";
import { getCompany, getSiteImage } from "@/lib/site-content/site-data";
import type { Locale } from "@/i18n/routing";

const ORG_ID = `${siteConfig.url}/#organization`;

async function logoUrl(): Promise<string> {
  return absImage(await getSiteImage("brand.logo"));
}

/** Organization structured data for the site (rendered via <JsonLd/>). */
export async function organizationJsonLd() {
  const [company, logo, t] = await Promise.all([
    getCompany(),
    logoUrl(),
    getTranslations("meta"),
  ]);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: t("brand"),
    url: siteConfig.url,
    logo,
    image: logo,
    email: company.email,
    telephone: company.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: company.offices[0]?.address.en.replace(/,?\n/g, ", "),
      addressCountry: "BD",
    },
    contactPoint: {
      "@type": "ContactPoint",
      telephone: company.phone,
      email: company.email,
      contactType: "customer service",
      areaServed: "BD",
      availableLanguage: ["en", "bn", "ja"],
    },
  };
}

/** WebSite node with a SearchAction (enables a sitelinks searchbox). */
export async function websiteJsonLd(locale: Locale) {
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteConfig.url}/#website`,
    name: t("brand"),
    url: `${siteConfig.url}${localePath(locale, "/")}`,
    inLanguage: locale,
    publisher: { "@id": ORG_ID },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteConfig.url}${localePath(locale, "/search")}?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

const WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/**
 * Structured hours from an office's English text ("Mon–Sat · 09:00–18:00
 * (BST)"). A person types that text, so one this cannot read leaves the node
 * out: no hours in a search result is better than wrong ones.
 */
function openingHours(text: string) {
  const match =
    /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\s*[–—-]\s*(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b.*?\b(\d{1,2}:\d{2})\s*[–—-]\s*(\d{1,2}:\d{2})\b/i.exec(
      text,
    );
  if (!match) return undefined;
  const [, from, to, opens, closes] = match;
  const dayIndex = (day: string) =>
    WEEK.findIndex((d) => d.toLowerCase().startsWith(day.toLowerCase()));
  const first = dayIndex(from);
  const days = ((dayIndex(to) - first + 7) % 7) + 1;
  return {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: Array.from({ length: days }, (_, i) => WEEK[(first + i) % 7]),
    opens: opens.padStart(5, "0"),
    closes: closes.padStart(5, "0"),
  };
}

/**
 * MedicalBusiness node(s) — one per office — with consistent NAP, geo, and
 * opening hours. Returns an array (valid as a single JSON-LD graph script).
 */
export async function localBusinessJsonLd(locale: Locale) {
  const [company, logo] = await Promise.all([getCompany(), logoUrl()]);
  return company.offices.map((o) => ({
    "@context": "https://schema.org",
    "@type": "MedicalBusiness",
    "@id": `${siteConfig.url}${localePath(locale, "/contact")}#${o.id}`,
    name: localize(o.name, locale),
    image: logo,
    url: `${siteConfig.url}${localePath(locale, "/contact")}`,
    telephone: o.phone,
    email: o.email,
    priceRange: "৳৳",
    address: {
      "@type": "PostalAddress",
      streetAddress: localize(o.address, locale).replace(/,?\n/g, ", "),
      addressCountry: "BD",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: o.lat,
      longitude: o.lng,
    },
    openingHoursSpecification: openingHours(o.hours.en),
    parentOrganization: { "@id": ORG_ID },
  }));
}

/** Breadcrumb structured data from an ordered list of {name, url}. */
export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
