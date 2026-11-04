import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/ui";
import { CompanyTabs } from "@/components/layout/section-tabs";
import { PageSections } from "@/components/site-editor/page-sections";
import { namespaceMetadata } from "@/lib/seo/metadata";
import { getSiteImage } from "@/lib/site-content/site-data";
import type { Locale } from "@/i18n/routing";
import {
  PhilosophyIntro,
  PhilosophyPillars,
  PhilosophyValues,
} from "@/components/company/philosophy-sections";
import { CompanyCta } from "@/components/company/cta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(
    locale as Locale,
    "pages.corporatePhilosophy",
    "/company/corporate-philosophy",
  );
}

export default async function CorporatePhilosophyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const hero = await getTranslations({ locale, namespace: "philosophy.hero" });
  const cta = await getTranslations({ locale, namespace: "philosophy.cta" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const heroImage = await getSiteImage("philosophy.hero");

  return (
    <PageSections page="company/corporate-philosophy">
      <PageHeader
        key="header"
        title={hero("title")}
        description={hero("description")}
        image={heroImage}
        imageAlt={hero("title")}
        imageSlot="philosophy.hero"
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("company") },
          { label: hero("breadcrumb") },
        ]}
      />
      <CompanyTabs key="tabs" />
      <PhilosophyIntro key="intro" />
      <PhilosophyPillars key="pillars" />
      <PhilosophyValues key="values" />
      <CompanyCta
        key="cta"
        title={cta("title")}
        description={cta("description")}
        primaryHref={cta("primaryHref")}
        primaryLabel={cta("primary")}
        secondaryHref={cta("secondaryHref")}
        secondaryLabel={cta("secondary")}
      />
    </PageSections>
  );
}
