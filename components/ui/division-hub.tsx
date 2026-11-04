import { getTranslations } from "next-intl/server";
import { PageHeader } from "./page-header";
import { ComingSoon } from "./coming-soon";
import { PageSections } from "@/components/site-editor/page-sections";
import { getSiteImage } from "@/lib/site-content/site-data";
import type { SiteImageSlot } from "@/lib/site-content/images";
import type { Locale } from "@/i18n/routing";

// Hero photo per division (others fall back to the plain text header).
const DIVISION_HERO: Record<string, SiteImageSlot | undefined> = {
  tourism: "tourism.hero",
  "health-corner": "healthCorner.hero",
};

/**
 * Standard division/blog hub: localized page header + branded "Coming soon"
 * empty state. Reads copy from the `hubs.<division>` catalog namespace; the
 * division is also its page id in the website editor (`lib/site-content/pages`).
 */
export async function DivisionHub({
  locale,
  division,
}: {
  locale: Locale;
  division: string;
}) {
  const t = await getTranslations({ locale, namespace: `hubs.${division}` });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const slot = DIVISION_HERO[division];
  const image = slot ? await getSiteImage(slot) : undefined;

  return (
    <PageSections page={division}>
      <PageHeader
        key="header"
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        image={image}
        imageSlot={slot}
        imageAlt={t("title")}
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: t("title") }]}
      />
      <ComingSoon key="comingSoon" />
    </PageSections>
  );
}
