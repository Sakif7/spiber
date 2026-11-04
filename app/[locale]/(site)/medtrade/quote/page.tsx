import { setRequestLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/ui/page-header";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { QuoteForm } from "@/components/instruments/quote-form";
import { getSessionUser } from "@/lib/auth/current-user";
import { findUserById } from "@/lib/repositories/users.repo";
import { listQuotationsByRequester } from "@/lib/repositories/quotations.repo";
import { pageMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "quotation" });
  return pageMetadata({
    locale: locale as Locale,
    path: "/medtrade/quote",
    title: t("pageTitle"),
    description: t("pageLede"),
    noindex: true,
  });
}

export default async function QuotePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "quotation" });
  const nav = await getTranslations({ locale, namespace: "nav" });

  const session = await getSessionUser().catch(() => null);
  let initialContact: React.ComponentProps<typeof QuoteForm>["initialContact"];
  if (session) {
    // A returning hospital should not have to type its own address again.
    const [user, past] = await Promise.all([
      findUserById(session.sub).catch(() => null),
      listQuotationsByRequester(session.sub).catch(() => []),
    ]);
    const last = past[0];
    initialContact = {
      name: last?.contact.name ?? user?.name ?? undefined,
      email: user?.email ?? session.email,
      organization: last?.contact.organization,
      phone: last?.contact.phone,
      designation: last?.contact.designation,
      department: last?.contact.department,
      address: last?.deliveryLocation.address,
      areaId: last?.deliveryLocation.areaId,
      city: last?.deliveryLocation.city,
    };
  }

  return (
    <>
      <PageHeader
        title={t("pageTitle")}
        description={t("pageLede")}
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("instruments"), href: "/medtrade" },
          { label: t("pageTitle") },
        ]}
      />
      <Section py="clamp(40px, 5vw, 72px)">
        <Container>
          <QuoteForm initialContact={initialContact} />
        </Container>
      </Section>
    </>
  );
}
