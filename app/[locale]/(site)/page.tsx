import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { draftMode } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { pageMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/i18n/routing";

import {
  Hero,
  type HeroChip,
  type HeroLiveChips,
} from "@/components/sections/hero";
import { Pillars } from "@/components/sections/pillars";
import { SkillDevelopment } from "@/components/sections/skill-development";
import { CapitalEquipment } from "@/components/sections/capital-equipment";
import { CSRBand } from "@/components/sections/csr-band";
import { StatsBand } from "@/components/sections/stats-band";
import { Testimonials } from "@/components/sections/testimonials";
import { Management } from "@/components/sections/management";
import { LatestNews } from "@/components/sections/latest-news";
import { CTABand } from "@/components/sections/cta-band";
import { getTestimonials } from "@/lib/services/landing.service";
import { getPublicTeam } from "@/lib/services/team.service";
import {
  listCategoryTree,
  type CategoryNode,
} from "@/lib/repositories/taxonomy.repo";
import { localize } from "@/lib/schemas/localized";
import {
  resolveHomeSections,
  type HomeSectionId,
} from "@/lib/site-content/home-sections";
import { getStoredHomeSections } from "@/lib/site-content/site-data";

export const revalidate = 60;

/**
 * Sections drawn from their own records, so click-to-edit can say where they
 * are edited instead of doing nothing.
 */
const EDITED_ELSEWHERE: Partial<
  Record<HomeSectionId, { href: string; label: string }>
> = {
  capitalEquipment: { href: "/admin/products", label: "Capital equipment" },
  testimonials: { href: "/admin/testimonials", label: "Testimonials" },
  management: {
    href: "/admin/company/website/team",
    label: "The managing body",
  },
  news: { href: "/admin/blog/posts", label: "Latest news" },
};

/**
 * Live chips for the hero bento: the first four top-level Medtrade and Spiber
 * Kart categories (admin order, real slugs) and Kart's health range for the
 * Health Corner tile. Any tile left out here falls back to the static chips in
 * the message catalog, so an empty or unreachable catalogue costs nothing.
 */
async function loadHeroChips(locale: Locale): Promise<HeroLiveChips> {
  const chips: HeroLiveChips = {};
  const toChips = (nodes: CategoryNode[], base: string): HeroChip[] =>
    nodes.slice(0, 4).map((n) => ({
      label: localize(n.name, locale),
      href: `${base}/${n.slug}`,
    }));
  try {
    const [instruments, marketplace] = await Promise.all([
      listCategoryTree("instruments"),
      listCategoryTree("marketplace"),
    ]);
    if (instruments.length) chips.medtrade = toChips(instruments, "/medtrade");
    if (marketplace.length) chips.kart = toChips(marketplace, "/kart/category");
    const health = marketplace.find((n) => n.slug === "health-and-wellness");
    if (health?.children.length)
      chips.health = toChips(health.children, "/kart/category");
  } catch {
    // Catalogue unavailable: the component renders its static chips.
  }
  return chips;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const meta = pageMetadata({
    locale: locale as Locale,
    path: "/",
    title: t("title"),
    description: t("description"),
  });
  // Home keeps its full brand title verbatim (no "%s — Spiber Med" template).
  return { ...meta, title: { absolute: t("title") } };
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Admin-managed homepage testimonials (only those with a portrait photo are
  // carousel-ready); falls back to the built-in set when none are configured.
  const [testimonials, heroChips, team] = await Promise.all([
    getTestimonials("general"),
    loadHeroChips(locale as Locale),
    getPublicTeam(locale as Locale),
  ]);
  const dbTestimonials = testimonials
    .filter((x) => x.imageSrc)
    .map((x) => ({
      quote: x.quote,
      name: x.name,
      designation: x.role,
      src: x.imageSrc as string,
    }));

  const SECTIONS: Record<HomeSectionId, ReactNode> = {
    hero: <Hero chips={heroChips} />,
    pillars: <Pillars />,
    skillDevelopment: <SkillDevelopment />,
    capitalEquipment: <CapitalEquipment />,
    csr: <CSRBand />,
    stats: <StatsBand />,
    testimonials: (
      <Testimonials
        items={dbTestimonials.length ? dbTestimonials : undefined}
      />
    ),
    management: <Management team={team.filter((m) => m.onHome)} />,
    news: <LatestNews />,
    cta: <CTABand />,
  };
  const sections = resolveHomeSections(await getStoredHomeSections());
  const editing = (await draftMode()).isEnabled;

  return (
    <>
      {sections
        .filter((s) => s.visible)
        .map((s) => {
          const elsewhere = editing ? EDITED_ELSEWHERE[s.id] : undefined;
          return (
            <Fragment key={s.id}>
              {elsewhere ? (
                <div
                  data-site-edit-href={elsewhere.href}
                  data-site-edit-label={elsewhere.label}
                >
                  {SECTIONS[s.id]}
                </div>
              ) : (
                SECTIONS[s.id]
              )}
            </Fragment>
          );
        })}
    </>
  );
}
