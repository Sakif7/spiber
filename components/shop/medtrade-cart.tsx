"use client";

import { useTranslations } from "next-intl";
import { CtaButton } from "@/components/ui/cta-button";
import { CartView } from "./cart-view";
import { ProposalLines } from "./proposal-lines";
import { useCart } from "./use-cart";
import { useQuoteList } from "./use-quote-list";

const heading = {
  fontSize: "var(--fs-h4)",
  color: "var(--color-text-strong)",
  margin: 0,
} as const;

const note = {
  margin: 0,
  color: "var(--color-text-muted)",
  maxWidth: "60ch",
} as const;

/**
 * Medtrade's one cart, for two kinds of product: those with a price and stock
 * can be paid for now; the rest wait for a proposal with today's price. Kept as
 * two lists underneath because they end in different places: an order, and a
 * sales order someone has to price.
 */
export function MedtradeCart() {
  const tc = useTranslations("shop.cart");
  const tq = useTranslations("quotation");
  const { cart, isLoading } = useCart("instruments");
  const { list, isLoading: listLoading } = useQuoteList();

  if (isLoading || listLoading) {
    return <p style={{ color: "var(--color-text-muted)" }}>…</p>;
  }

  const buying = (cart?.items.length ?? 0) > 0;
  const requesting = (list?.items.length ?? 0) > 0;

  // Empty: the shared cart already says so, with the way back to the catalogue.
  if (!requesting) {
    return <CartView storefront="instruments" basePath="/medtrade" />;
  }

  return (
    <div style={{ display: "grid", gap: "var(--s-10)", maxWidth: 760 }}>
      <section style={{ display: "grid", gap: "var(--s-5)" }}>
        <div style={{ display: "grid", gap: "var(--s-2)" }}>
          <h2 style={heading}>{tq("cartRequestTitle")}</h2>
          <p style={note}>{tq("cartRequestNote")}</p>
        </div>
        <ProposalLines />
        <div style={{ display: "flex", gap: "var(--s-4)", flexWrap: "wrap" }}>
          <CtaButton href="/medtrade/quote">{tq("requestQuotation")}</CtaButton>
          {!buying && (
            <CtaButton href="/medtrade" variant="secondary">
              {tc("continue")}
            </CtaButton>
          )}
        </div>
      </section>

      {buying && (
        <section style={{ display: "grid", gap: "var(--s-5)" }}>
          <div style={{ display: "grid", gap: "var(--s-2)" }}>
            <h2 style={heading}>{tq("cartBuyTitle")}</h2>
            <p style={note}>{tq("cartBuyNote")}</p>
          </div>
          <CartView storefront="instruments" basePath="/medtrade" />
        </section>
      )}
    </div>
  );
}
