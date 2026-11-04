import { setRequestLocale, getTranslations } from "next-intl/server";
import { redirect, notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { PageSections } from "@/components/site-editor/page-sections";
import { getSessionUser } from "@/lib/auth/current-user";
import { canEditSite } from "@/lib/site-content/edit-mode";
import {
  getAnyMedicalCaseByNumber,
  listMedicalCasesByUser,
} from "@/lib/repositories/medicalCases.repo";
import { formatBDT } from "@/lib/money";
import type { Locale } from "@/i18n/routing";
import { CtaButton } from "@/components/ui/cta-button";
import { tourismPayView } from "@/lib/services/tourism-payment.service";

export const dynamic = "force-dynamic";

const card: React.CSSProperties = {
  border: "1px solid var(--color-border)",
  background: "var(--color-surface)",
  borderRadius: "var(--r-lg)",
  padding: "var(--s-5)",
  display: "grid",
  gap: "var(--s-3)",
  maxWidth: 640,
};

export default async function AccountCaseDetailPage({
  params,
}: {
  params: Promise<{ locale: string; number: string }>;
}) {
  const { locale, number } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: "tourism" });
  const a = await getTranslations({ locale, namespace: "account" });
  const st = await getTranslations({
    locale,
    namespace: "tourism.status.case",
  });
  const cl = await getTranslations({ locale, namespace: "tourism.checklist" });

  const user = await getSessionUser();
  if (!user)
    redirect(`/${locale}?auth=login&next=/${locale}/account/cases/${number}`);

  // Ownership-guaranteed: only the user's own cases (documents never exposed).
  const mine = await listMedicalCasesByUser(user.sub).catch(() => []);
  // The website editor's preview opens this page on someone's case to show its
  // words: a super admin, who can read any case in the admin anyway.
  const c =
    mine.find((x) => x.caseNumber === number) ??
    ((await canEditSite())
      ? await getAnyMedicalCaseByNumber(number).catch(() => null)
      : null);
  if (!c) notFound();
  // What the quote collects online: its pay link, or that it is paid.
  const pay = await tourismPayView("medical_case", String(c._id)).catch(
    () => null,
  );

  return (
    <>
      <PageSections page="account/cases/:number">
        <PageHeader
          key="header"
          title={c.caseNumber}
          breadcrumbs={[
            { label: a("breadcrumb"), href: "/account" },
            { label: t("account.title"), href: "/account/cases" },
            { label: c.caseNumber },
          ]}
        />
      </PageSections>
      <Section py="clamp(48px, 6vw, 80px)">
        <Container style={{ display: "grid", gap: "var(--s-5)" }}>
          <PageSections page="account/cases/:number">
            <div key="status" style={card}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <strong style={{ color: "var(--color-text-strong)" }}>
                  {t("lookup.statusLabel")}
                </strong>
                <span
                  style={{
                    padding: "4px 12px",
                    borderRadius: "var(--r-pill)",
                    background: "var(--color-secondary-soft)",
                    color: "var(--color-text-strong)",
                    fontWeight: 600,
                    fontSize: "var(--fs-caption)",
                  }}
                >
                  {st(c.status)}
                </span>
              </div>
              {c.requestedService && (
                <span
                  style={{
                    color: "var(--color-text-muted)",
                    fontSize: "var(--fs-body-sm)",
                  }}
                >
                  {c.requestedService}
                </span>
              )}
            </div>

            {c.quotation?.amountMinor != null && (
              <div key="quotation" style={card}>
                <strong style={{ color: "var(--color-text-strong)" }}>
                  {t("lookup.quotation")}
                </strong>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: "var(--color-text-muted)" }}>
                    {t("package.estimatedCost")}
                  </span>
                  <strong>{formatBDT(c.quotation.amountMinor, l)}</strong>
                </div>
                {c.quotation.notes && (
                  <p style={{ margin: 0 }}>{c.quotation.notes}</p>
                )}
                <span
                  style={{
                    color: "var(--color-text-muted)",
                    fontSize: "var(--fs-caption)",
                  }}
                >
                  {t("cost.estimate")}
                </span>
              </div>
            )}

            {pay?.state === "open" ? (
              <div key="payment" style={card}>
                <span style={{ color: "var(--color-text-muted)" }}>
                  {t("payment.openNote", {
                    amount: formatBDT(pay.amountMinor, l),
                  })}
                </span>
                <div>
                  <CtaButton href={pay.path}>
                    {t("payment.payOnline", {
                      amount: formatBDT(pay.amountMinor, l),
                    })}
                  </CtaButton>
                </div>
              </div>
            ) : pay?.state === "paid" ? (
              <div key="payment" style={card}>
                <strong style={{ color: "var(--color-success)" }}>
                  {t("payment.paid", { amount: formatBDT(pay.amountMinor, l) })}
                </strong>
              </div>
            ) : null}

            <div key="checklist" style={card}>
              <strong style={{ color: "var(--color-text-strong)" }}>
                {t("lookup.checklist")}
              </strong>
              {(
                [
                  "appointment",
                  "visa",
                  "airTicket",
                  "accommodation",
                  "airportTransfer",
                ] as const
              ).map((k) => {
                const item = c.arrangementChecklist?.[k];
                return (
                  <div
                    key={k}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "var(--fs-body-sm)",
                    }}
                  >
                    <span>{cl(k)}</span>
                    <span
                      style={{
                        color: item?.done
                          ? "var(--color-success)"
                          : "var(--color-text-muted)",
                      }}
                    >
                      {item?.done ? cl("done") : cl("pending")}
                    </span>
                  </div>
                );
              })}
            </div>
          </PageSections>
        </Container>
      </Section>
    </>
  );
}
