import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHeader } from "@/components/ui";
import { CompanyTabs } from "@/components/layout/section-tabs";
import { PageSections } from "@/components/site-editor/page-sections";
import { namespaceMetadata } from "@/lib/seo/metadata";
import { getSiteImage } from "@/lib/site-content/site-data";
import type { Locale } from "@/i18n/routing";
import {
  VisionIntro,
  VisionCompass,
  VisionTransformations,
} from "@/components/company/vision-sections";
import { CompanyCta } from "@/components/company/cta";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(
    locale as Locale,
    "pages.vision2040",
    "/company/vision-2040",
  );
}

export default async function Vision2040Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const hero = await getTranslations({ locale, namespace: "vision2040.hero" });
  const cta = await getTranslations({ locale, namespace: "vision2040.cta" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const heroImage = await getSiteImage("vision.hero");

  return (
    <PageSections page="company/vision-2040">
      <PageHeader
        key="header"
        title={hero("title")}
        description={hero("description")}
        image={heroImage}
        imageAlt={hero("title")}
        imageSlot="vision.hero"
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("company") },
          { label: hero("breadcrumb") },
        ]}
      />
      <CompanyTabs key="tabs" />
      <VisionIntro key="intro" />
      <VisionCompass key="compass" />
      <VisionTransformations key="transformations" />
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
