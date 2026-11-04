import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { Link } from "@/i18n/navigation";

// NOTE: policy COPY is a sensible draft for Bangladesh e-commerce norms —
// flag for client review before launch. The 7-day figure must stay in sync
// with RETURN_WINDOW_DAYS (lib/schemas/order.ts), which drives refund
// eligibility on delivered orders.

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "returns" });
  return { title: t("title"), description: t("lede") };
}

export default async function KartReturnsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "returns" });
  const nav = await getTranslations({ locale, namespace: "nav" });
  const sections = t.raw("sections") as { title: string; body: string }[];

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("lede")}
        breadcrumbs={[
          { label: nav("home"), href: "/" },
          { label: nav("marketplace"), href: "/kart" },
          { label: t("title") },
        ]}
      />
      <Section py="clamp(48px, 6vw, 88px)">
        <Container narrow>
          <div style={{ display: "grid", gap: "var(--s-7)", maxWidth: "70ch" }}>
            {sections.map(({ title, body }, s) => (
              <section key={s} style={{ display: "grid", gap: "var(--s-3)" }}>
                <h2
                  style={{
                    margin: 0,
                    fontSize: "var(--fs-h4)",
                    fontFamily: "var(--font-display)",
                    color: "var(--color-text-strong)",
                  }}
                >
                  {title}
                </h2>
                {/* One paragraph per line; only the last still holds the
                    string's marks, so each says which text it came from. */}
                {body.split("\n").map((para, i) => (
                  <p
                    key={i}
                    data-site-text={body}
                    style={{
                      margin: 0,
                      color: "var(--color-text)",
                      lineHeight: "var(--lh-body)",
                    }}
                  >
                    {para}
                  </p>
                ))}
              </section>
            ))}
            <p
              style={{
                margin: 0,
                paddingTop: "var(--s-4)",
                borderTop: "1px solid var(--color-hairline)",
                color: "var(--color-text-muted)",
                fontSize: "var(--fs-body-sm)",
              }}
            >
              {t("ordersHint")}{" "}
              <Link
                href="/account/orders"
                style={{ color: "var(--color-brand-deep)", fontWeight: 600 }}
              >
                {t("ordersLink")}
              </Link>
            </p>
          </div>
        </Container>
      </Section>
    </>
  );
}
