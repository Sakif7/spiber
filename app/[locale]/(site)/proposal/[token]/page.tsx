import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { ProposalAnswer } from "@/components/shop/proposal-answer";
import { formatBDT } from "@/lib/money";
import { bcp47 } from "@/lib/i18n/intl-locale";
import { proposalView } from "@/lib/services/proposal-response.service";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

// One client's prices: never indexed, and the token in the address never
// travels anywhere else in a Referer header.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "quotation.proposal" });
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

/**
 * A proposal, on its own page: what was offered, and the customer's answer to
 * it. No sign-in; the token in the email is the key.
 */
export default async function ProposalPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;
  const t = await getTranslations({ locale, namespace: "quotation.proposal" });

  const view = await proposalView(token);
  if (!view) notFound();

  const date = (iso: string) =>
    new Intl.DateTimeFormat(bcp47(l), { dateStyle: "long" }).format(
      new Date(iso),
    );
  const money = (minor: number) => formatBDT(minor, l);
  const hasLines = view.lines.length > 0;

  const headline: Record<typeof view.state, string> = {
    preparing: t("preparingTitle"),
    open: t("openTitle"),
    unpriced: t("unpricedTitle"),
    expired: t("expiredTitle"),
    accepted: t("acceptedTitle"),
    changes: t("changesTitle"),
    invoiced: t("invoicedTitle"),
    closed: t("closedTitle"),
  };
  const note: Record<typeof view.state, string> = {
    preparing: t("preparingNote"),
    open: t("openNote"),
    unpriced: t("unpricedNote"),
    expired: view.validUntil
      ? t("expiredNote", { date: date(view.validUntil) })
      : t("unpricedNote"),
    accepted: t("acceptedNote"),
    changes: t("changesNote"),
    invoiced: t("invoicedNote"),
    closed: t("closedNote"),
  };

  return (
    <section style={{ paddingBlock: "clamp(40px, 6vw, 88px)" }}>
      <Container style={{ display: "grid", gap: "var(--s-6)", maxWidth: 820 }}>
        <div style={{ display: "grid", gap: "var(--s-2)" }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "var(--fs-caption)",
              color: "var(--color-text-muted)",
            }}
          >
            {t("reference", { ref: view.reference })}
            {view.version
              ? ` · ${t("version", { version: view.version })}`
              : ""}
          </div>
          <h1
            style={{
              fontSize: "var(--fs-h2)",
              color: "var(--color-text-strong)",
              lineHeight: 1.12,
              margin: 0,
            }}
          >
            {headline[view.state]}
          </h1>
          <p
            style={{
              margin: 0,
              color: "var(--color-text-muted)",
              maxWidth: "60ch",
            }}
          >
            {note[view.state]}
          </p>
        </div>

        {hasLines && (
          <div
            style={{
              border: "1px solid var(--color-border)",
              borderRadius: "var(--r-lg)",
              background: "var(--color-surface)",
              padding: "var(--s-6)",
              display: "grid",
              gap: "var(--s-4)",
            }}
          >
            <div>
              <div
                style={{ fontWeight: 600, color: "var(--color-text-strong)" }}
              >
                {view.organisation}
              </div>
              <div
                style={{
                  fontSize: "var(--fs-caption)",
                  color: "var(--color-text-muted)",
                }}
              >
                {view.contactName}
                {view.generatedAt
                  ? ` · ${t("issuedOn", { date: date(view.generatedAt) })}`
                  : ""}
                {view.validUntil
                  ? ` · ${t("validUntil", { date: date(view.validUntil) })}`
                  : ""}
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: "var(--fs-body-sm)",
                }}
              >
                <thead>
                  <tr
                    style={{
                      textAlign: "left",
                      color: "var(--color-text-muted)",
                    }}
                  >
                    <th style={{ padding: "8px 8px 8px 0", fontWeight: 500 }}>
                      {t("item")}
                    </th>
                    {!view.perPiece && (
                      <th
                        style={{
                          padding: 8,
                          fontWeight: 500,
                          textAlign: "right",
                        }}
                      >
                        {t("qty")}
                      </th>
                    )}
                    <th
                      style={{
                        padding: 8,
                        fontWeight: 500,
                        textAlign: "right",
                      }}
                    >
                      {t("unitPrice")}
                    </th>
                    {!view.perPiece && (
                      <th
                        style={{
                          padding: "8px 0 8px 8px",
                          fontWeight: 500,
                          textAlign: "right",
                        }}
                      >
                        {t("lineTotal")}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {view.lines.map((line, i) => (
                    <tr
                      key={i}
                      style={{ borderTop: "1px solid var(--color-hairline)" }}
                    >
                      <td style={{ padding: "10px 8px 10px 0" }}>
                        <div style={{ color: "var(--color-text-strong)" }}>
                          {line.description}
                        </div>
                        {line.detail && (
                          <div
                            style={{
                              fontSize: "var(--fs-caption)",
                              color: "var(--color-text-muted)",
                            }}
                          >
                            {line.detail}
                          </div>
                        )}
                      </td>
                      {!view.perPiece && (
                        <td style={{ padding: 8, textAlign: "right" }}>
                          {line.qty}
                        </td>
                      )}
                      <td
                        style={{
                          padding: 8,
                          textAlign: "right",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {money(line.unitPriceMinor)}
                      </td>
                      {!view.perPiece && (
                        <td
                          style={{
                            padding: "8px 0 8px 8px",
                            textAlign: "right",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {money(line.lineTotalMinor)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!view.perPiece && (
              <dl
                style={{
                  margin: 0,
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: "6px var(--s-4)",
                  justifyContent: "end",
                  borderTop: "1px solid var(--color-hairline)",
                  paddingTop: "var(--s-4)",
                  fontSize: "var(--fs-body-sm)",
                }}
              >
                <dt style={{ color: "var(--color-text-muted)" }}>
                  {t("subtotal")}
                </dt>
                <dd style={{ margin: 0, textAlign: "right" }}>
                  {money(view.subtotalMinor)}
                </dd>
                {view.discountMinor > 0 && (
                  <>
                    <dt style={{ color: "var(--color-text-muted)" }}>
                      {t("discount")}
                    </dt>
                    <dd style={{ margin: 0, textAlign: "right" }}>
                      −{money(view.discountMinor)}
                    </dd>
                  </>
                )}
                {view.vatMinor > 0 && (
                  <>
                    <dt style={{ color: "var(--color-text-muted)" }}>
                      {t("vat")}
                    </dt>
                    <dd style={{ margin: 0, textAlign: "right" }}>
                      {money(view.vatMinor)}
                    </dd>
                  </>
                )}
                {view.deliveryMinor > 0 && (
                  <>
                    <dt style={{ color: "var(--color-text-muted)" }}>
                      {t("delivery")}
                    </dt>
                    <dd style={{ margin: 0, textAlign: "right" }}>
                      {money(view.deliveryMinor)}
                    </dd>
                  </>
                )}
                <dt
                  style={{
                    fontWeight: 700,
                    color: "var(--color-text-strong)",
                  }}
                >
                  {t("total")}
                </dt>
                <dd
                  style={{
                    margin: 0,
                    textAlign: "right",
                    fontWeight: 700,
                    color: "var(--color-text-strong)",
                  }}
                >
                  {money(view.totalMinor)}
                </dd>
              </dl>
            )}

            {/* Plain <a>: an API download route, not an app page. */}
            <a
              href={`/api/proposals/${token}/pdf`}
              target="_blank"
              rel="noreferrer"
              style={{
                width: "fit-content",
                color: "var(--color-brand-deep)",
                textDecoration: "underline",
                fontWeight: 600,
              }}
            >
              {t("download")}
            </a>
          </div>
        )}

        <ProposalAnswer
          token={token}
          canAccept={view.state === "open" || view.state === "changes"}
          canAskChanges={
            view.state === "open" ||
            view.state === "changes" ||
            view.state === "unpriced" ||
            view.state === "expired"
          }
          contactName={view.contactName}
        />
      </Container>
    </section>
  );
}
