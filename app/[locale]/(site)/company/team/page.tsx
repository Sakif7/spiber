import { draftMode } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Container, PageHeader, Section } from "@/components/ui";
import { TeamGrid } from "@/components/sections/team-grid";
import { CompanyTabs } from "@/components/layout/section-tabs";
import { getPublicTeam } from "@/lib/services/team.service";
import { namespaceMetadata } from "@/lib/seo/metadata";
import { getSiteImage } from "@/lib/site-content/site-data";
import type { Locale } from "@/i18n/routing";

export const revalidate = 60;

/** Rows that come out even, so no card is stranded alone on the last row. */
function columnsFor(count: number): 3 | 4 {
  return count % 4 === 0 || count % 4 === 3 ? 4 : 3;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(locale as Locale, "pages.team", "/company/team");
}

export default async function ManagingBodyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "pages.team" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const team = await getPublicTeam(locale as Locale);
  const editing = (await draftMode()).isEnabled;
  const heroImage = await getSiteImage("team.hero");

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        image={heroImage}
        imageAlt={t("title")}
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("company") },
          { label: t("breadcrumb") },
        ]}
      />
      <CompanyTabs />

      <Section>
        <Container>
          {/* Everyone, directors first. */}
          <div
            {...(editing
              ? {
                  "data-site-edit-href": "/admin/company/website/team",
                  "data-site-edit-label": "The managing body",
                }
              : {})}
          >
            <TeamGrid team={team} columns={columnsFor(team.length)} />
          </div>
        </Container>
      </Section>
    </>
  );
}
