import { notFound } from "next/navigation";
import { unitAvailable } from "@/lib/inventory/tracking";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { Truck, BadgeCheck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Breadcrumb } from "@/components/ui/site-breadcrumb";
import { CardGrid } from "@/components/ui/card-grid";
import { JsonLd } from "@/components/ui/json-ld";
import { RecentlyViewed } from "@/components/ui/recently-viewed";
import { Link } from "@/i18n/navigation";
import { ProductGallery } from "@/components/shop/product-gallery";
import { AddToQuoteBox } from "@/components/shop/add-to-quote-box";
import { MedtradeBuyBox } from "@/components/shop/medtrade-buy-box";
import { PriceTag } from "@/components/shop/price-tag";
import { WishlistButton } from "@/components/shop/wishlist-button";
import { ProductCard } from "@/components/shop/product-card";
import { ShareButtons } from "@/components/blog/share-buttons";
import { PageSections } from "@/components/site-editor/page-sections";
import {
  getProductBySlug,
  listRelatedProducts,
} from "@/lib/repositories/products.repo";
import {
  getBrandById,
  getCategoryById,
  listBrands,
} from "@/lib/repositories/taxonomy.repo";
import { listWishlistProductIds } from "@/lib/repositories/wishlist.repo";
import { getSessionUser } from "@/lib/auth/current-user";
import { localize } from "@/lib/schemas/localized";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { fromMinor } from "@/lib/money";
import { siteConfig } from "@/lib/site-config";
import { localePath } from "@/lib/i18n/intl-locale";
import type { Locale } from "@/i18n/routing";

export const dynamic = "force-dynamic";

/** Read by position beside the catalogue's `shop.product.trust`. */
const TRUST_ICONS = [Truck, BadgeCheck];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const product = await getProductBySlug(slug, "instruments").catch(() => null);
  if (!product) return {};
  return pageMetadata({
    locale: locale as Locale,
    path: `/medtrade/product/${slug}`,
    title: localize(product.name, locale as Locale),
    description: product.description
      ? localize(product.description, locale as Locale)
      : undefined,
    image: product.images?.[0],
  });
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const l = locale as Locale;
  const localeBase = siteConfig.url + localePath(l, "/").replace(/\/$/, "");
  const t = await getTranslations({ locale, namespace: "shop.product" });
  const tq = await getTranslations({ locale, namespace: "quotation" });
  const nav = await getTranslations({ locale, namespace: "nav" });

  const product = await getProductBySlug(slug, "instruments").catch(() => null);
  if (!product) notFound();

  const name = localize(product.name, l);
  const productId = String(product._id);
  const sessionUser = await getSessionUser().catch(() => null);
  const [related, brand, category, wishIds, allBrands] = await Promise.all([
    listRelatedProducts(
      String(product.categoryId),
      productId,
      4,
      "instruments",
    ).catch(() => []),
    product.brandId
      ? getBrandById(String(product.brandId)).catch(() => null)
      : Promise.resolve(null),
    product.categoryId
      ? getCategoryById(String(product.categoryId)).catch(() => null)
      : Promise.resolve(null),
    sessionUser
      ? listWishlistProductIds(sessionUser.sub).catch((): string[] => [])
      : Promise.resolve<string[]>([]),
    listBrands().catch(() => []),
  ]);
  const wishlisted = wishIds.includes(productId);
  const trust = t.raw("trust") as { title: string; note: string }[];
  // Brand + category labels for the related rail (categoryName drives the
  // eyebrow — delete the categoryName prop below to drop it).
  const relBrandMap = new Map(
    allBrands.map((b) => [String(b._id), localize(b.name, l)]),
  );
  const relCategoryName = category ? localize(category.name, l) : undefined;

  // Medtrade is a quote/RFQ catalogue: most items are "price on request" and
  // carry no reviews. Google's Product snippet requires offers | review |
  // aggregateRating, so we only emit Product structured data for items that
  // actually have a price (a valid Offer) — otherwise it would be flagged
  // invalid. Priceless items keep the BreadcrumbList only.
  const productOffer =
    product.priceMinor != null
      ? {
          "@type": "Offer",
          priceCurrency: "BDT",
          price: fromMinor(product.priceMinor).toFixed(2),
          availability:
            (unitAvailable(product, null) ?? 0) > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          url: `${localeBase}/medtrade/product/${slug}`,
        }
      : undefined;

  const jsonLd = productOffer
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name,
        sku: product.sku,
        image: product.images,
        description: product.description
          ? localize(product.description, l)
          : undefined,
        brand: brand
          ? { "@type": "Brand", name: localize(brand.name, l) }
          : undefined,
        offers: productOffer,
      }
    : null;

  // Buying needs a price and something to send. Anything else asks for a
  // proposal, where a person confirms today's price and availability.
  const available = unitAvailable(product, null) ?? 0;
  const buyable = product.priceMinor != null && available > 0;

  const mono: React.CSSProperties = {
    fontFamily: "var(--font-mono)",
    fontSize: "var(--fs-caption)",
    color: "var(--color-text-muted)",
  };

  return (
    <section style={{ paddingBlock: "clamp(28px, 4vw, 56px)" }}>
      {jsonLd && <JsonLd data={jsonLd} />}
      <JsonLd
        data={breadcrumbJsonLd([
          { name: nav("home"), url: `${localeBase}` },
          { name: nav("instruments"), url: `${localeBase}/medtrade` },
          ...(category
            ? [
                {
                  name: localize(category.name, l),
                  url: `${localeBase}/medtrade/${category.slug}`,
                },
              ]
            : []),
          { name, url: `${localeBase}/medtrade/product/${slug}` },
        ])}
      />
      <Container
        style={{ display: "flex", flexDirection: "column", gap: "var(--s-10)" }}
      >
        <PageSections page="medtrade/product/:slug">
          <Breadcrumb
            key="breadcrumb"
            items={[
              { label: nav("home"), href: "/" },
              { label: nav("instruments"), href: "/medtrade" },
              ...(category
                ? [
                    {
                      label: localize(category.name, l),
                      href: `/medtrade/${category.slug}`,
                    },
                  ]
                : []),
              { label: name },
            ]}
          />

          <div
            key="details"
            className="equal-2col"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.05fr) minmax(0, 1fr)",
              gap: "var(--s-10)",
              alignItems: "start",
            }}
          >
            <ProductGallery images={product.images} name={name} />

            {/* Quote column */}
            <div style={{ display: "grid", gap: "var(--s-5)" }}>
              {brand && (
                <span style={{ ...mono, color: "var(--color-brand-deep)" }}>
                  {localize(brand.name, l)}
                </span>
              )}
              <h1
                style={{
                  fontSize: "var(--fs-h2)",
                  color: "var(--color-text-strong)",
                  lineHeight: 1.12,
                  margin: 0,
                }}
              >
                {name}
              </h1>

              {/* A price where there is one (a range when a negotiation floor is
                set); otherwise "price on request". */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: "var(--fs-h4)",
                  fontFamily: "var(--font-display)",
                  color: "var(--color-brand-deep)",
                  fontWeight: 700,
                }}
              >
                <PriceTag
                  minor={product.priceMinor}
                  floorMinor={product.floorPriceMinor}
                  locale={l}
                  fallback={tq("priceOnRequest")}
                />
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: "var(--fs-body-sm)",
                  color: "var(--color-text-muted)",
                  maxWidth: "46ch",
                }}
              >
                {product.priceMinor == null
                  ? tq("priceOnRequestNote")
                  : !buyable
                    ? tq("outOfStockNote")
                    : product.floorPriceMinor != null &&
                        product.floorPriceMinor < product.priceMinor
                      ? tq("negotiableNote")
                      : tq("medtradeDeliveryNote")}
              </p>

              <hr
                style={{
                  border: 0,
                  borderTop: "1px solid var(--color-border)",
                  margin: 0,
                }}
              />

              {/* Priced and in stock → cart/buy-now, plus asking for a proposal
                on volume. Otherwise → the proposal path only. */}
              {buyable ? (
                <MedtradeBuyBox productId={productId} stockQty={available} />
              ) : (
                <AddToQuoteBox productId={productId} />
              )}

              <div
                style={{
                  display: "flex",
                  gap: "var(--s-5)",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <WishlistButton
                  productId={productId}
                  initialWishlisted={wishlisted}
                  withLabel
                />
              </div>

              <ShareButtons title={name} />

              <div
                style={{
                  ...mono,
                  display: "flex",
                  gap: "var(--s-4)",
                  flexWrap: "wrap",
                }}
              >
                <span>
                  {t("sku")}: {product.sku}
                </span>
                {category && (
                  <span>
                    {t("categories")}:{" "}
                    <Link
                      href={`/medtrade/${category.slug}`}
                      style={{ color: "var(--color-brand-deep)" }}
                    >
                      {localize(category.name, l)}
                    </Link>
                  </span>
                )}
              </div>

              {/* Trust badges */}
              {trust.length > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "var(--s-3)",
                  }}
                >
                  {trust.map(({ title, note }, i) => {
                    const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
                    return (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          gap: 10,
                          alignItems: "flex-start",
                          padding: "var(--s-3) var(--s-4)",
                          border: "1px solid var(--color-border)",
                          borderRadius: "var(--r-lg)",
                        }}
                      >
                        <Icon
                          size={18}
                          color="var(--color-brand)"
                          strokeWidth={1.75}
                          style={{ flexShrink: 0, marginTop: 2 }}
                        />
                        <div style={{ display: "grid", gap: 2 }}>
                          <strong
                            style={{
                              fontSize: "var(--fs-body-sm)",
                              color: "var(--color-text-strong)",
                            }}
                          >
                            {title}
                          </strong>
                          <span
                            style={{
                              fontSize: "var(--fs-caption)",
                              color: "var(--color-text-muted)",
                              lineHeight: 1.45,
                            }}
                          >
                            {note}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sections */}
          <div
            key="overview"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "var(--s-8)",
              maxWidth: 820,
            }}
          >
            {product.description && (
              <SectionBlock title={t("overview")}>
                <p
                  style={{
                    color: "var(--color-text)",
                    lineHeight: "var(--lh-body)",
                    whiteSpace: "pre-line",
                    margin: 0,
                  }}
                >
                  {localize(product.description, l)}
                </p>
              </SectionBlock>
            )}

            {product.specs.length > 0 && (
              <SectionBlock title={t("specifications")}>
                <table style={{ borderCollapse: "collapse", width: "100%" }}>
                  <tbody>
                    {product.specs.map((s, i) => (
                      <tr
                        key={i}
                        style={{ borderTop: "1px solid var(--color-hairline)" }}
                      >
                        <th
                          style={{
                            textAlign: "left",
                            padding: "10px 16px 10px 0",
                            color: "var(--color-text-muted)",
                            fontWeight: 500,
                            width: "40%",
                            verticalAlign: "top",
                          }}
                        >
                          {localize(s.key, l)}
                        </th>
                        <td style={{ padding: "10px 0" }}>
                          {localize(s.value, l)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </SectionBlock>
            )}
          </div>

          {related.length > 0 && (
            <Rail key="related" title={t("youMayLike")}>
              <CardGrid columns={4}>
                {related.map((p) => (
                  <ProductCard
                    key={String(p._id)}
                    product={p}
                    locale={l}
                    mode="instruments"
                    brandName={
                      p.brandId ? relBrandMap.get(String(p.brandId)) : undefined
                    }
                    categoryName={relCategoryName}
                  />
                ))}
              </CardGrid>
            </Rail>
          )}

          <RecentlyViewed
            key="recent"
            title={t("recentlyViewed")}
            current={{
              href: `/medtrade/product/${slug}`,
              name,
              image: product.images[0],
              meta: undefined,
            }}
          />
        </PageSections>
      </Container>
    </section>
  );
}

function SectionBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "var(--s-4)" }}
    >
      <h2
        style={{ fontSize: "var(--fs-h4)", color: "var(--color-text-strong)" }}
      >
        {title}
      </h2>
      {children}
    </div>
  );
}

function Rail({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{ display: "flex", flexDirection: "column", gap: "var(--s-5)" }}
    >
      <h2
        style={{ fontSize: "var(--fs-h4)", color: "var(--color-text-strong)" }}
      >
        {title}
      </h2>
      {children}
    </div>
  );
}
