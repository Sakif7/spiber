import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/ui";
import { CompanyTabs } from "@/components/layout/section-tabs";
import { PageSections } from "@/components/site-editor/page-sections";
import { getSiteImage } from "@/lib/site-content/site-data";
import { namespaceMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/i18n/routing";

import { AboutPassion } from "@/components/about/passion";
import { AboutStats } from "@/components/about/stats";
import { AboutEncounter } from "@/components/about/encounter";
import { AboutMessage } from "@/components/about/message";
import { AboutCta } from "@/components/about/cta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(locale as Locale, "pages.about", "/company/about");
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "about.hero" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const hero = await getSiteImage("about.hero");

  return (
    <PageSections page="company/about">
      <PageHeader
        key="header"
        title={t("title")}
        description={t("description")}
        image={hero}
        imageAlt={t("title")}
        imageSlot="about.hero"
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("company") },
          { label: t("breadcrumb") },
        ]}
      />
      <CompanyTabs key="tabs" />
      <AboutPassion key="passion" />
      <AboutStats key="stats" />
      <AboutEncounter key="encounter" />
      <AboutMessage key="message" />
      <AboutCta key="cta" />
    </PageSections>
  );
}
