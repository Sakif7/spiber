"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { CtaButton } from "@/components/ui/cta-button";
import { QtyStepper } from "./qty-stepper";
import { useCart } from "./use-cart";
import { useQuoteList } from "./use-quote-list";

/**
 * Buy box for a Medtrade product with a price and stock: add to the cart, buy
 * now, or ask for a proposal.
 *
 * Asking for a proposal is not a discount button: it puts the item on the same
 * path as a price-less one, where a person prices it against the product's
 * floor price. Checkout itself always bills the list price.
 *
 * Anything without a price or stock gets `AddToQuoteBox` instead.
 */
export function MedtradeBuyBox({
  productId,
  stockQty,
}: {
  productId: string;
  stockQty: number;
}) {
  const t = useTranslations("shop.product");
  const tq = useTranslations("quotation");
  const router = useRouter();
  const { add } = useCart("instruments");
  const quote = useQuoteList();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const max = Math.min(999, stockQty);
  const canBuy = !add.isPending;
  // CtaButton has no `disabled` prop — the codebase disables via opacity +
  // pointer-events (see components/marketplace/buy-box.tsx).
  const offStyle = (enabled: boolean) => ({
    opacity: enabled ? 1 : 0.5,
    pointerEvents: enabled ? ("auto" as const) : ("none" as const),
  });

  return (
    <div style={{ display: "grid", gap: "var(--s-4)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--s-3)" }}>
        <span
          style={{
            fontSize: "var(--fs-body-sm)",
            color: "var(--color-text-muted)",
          }}
        >
          {t("quantity")}
        </span>
        <QtyStepper value={qty} onChange={setQty} max={max} />
        {stockQty <= 10 && (
          <span
            style={{
              fontSize: "var(--fs-caption)",
              color: "var(--color-warning, var(--color-text-muted))",
            }}
          >
            {t("lowStock", { count: stockQty })}
          </span>
        )}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "var(--s-3)",
        }}
      >
        <CtaButton
          variant="secondary"
          style={offStyle(canBuy)}
          onClick={() =>
            canBuy &&
            add.mutate({ productId, qty }, { onSuccess: () => setAdded(true) })
          }
        >
          {add.isPending ? t("adding") : t("addToCart")}
        </CtaButton>
        <CtaButton
          style={offStyle(canBuy)}
          onClick={() =>
            canBuy &&
            add.mutate(
              { productId, qty },
              { onSuccess: () => router.push("/medtrade/checkout") },
            )
          }
        >
          {t("buyNow")}
        </CtaButton>
      </div>

      <CtaButton
        variant="secondary"
        style={offStyle(!quote.add.isPending)}
        onClick={() =>
          !quote.add.isPending &&
          quote.add.mutate(
            { productId, qty },
            { onSuccess: () => router.push("/medtrade/cart") },
          )
        }
      >
        {quote.add.isPending ? tq("adding") : tq("negotiatePrice")}
      </CtaButton>

      {added && (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: "var(--fs-small)",
          }}
        >
          <span style={{ color: "var(--color-success)" }}>✓ {t("added")}</span>
          <Link
            href="/medtrade/cart"
            style={{
              color: "var(--color-brand-deep)",
              textDecoration: "underline",
            }}
          >
            {t("viewCart")}
          </Link>
        </span>
      )}
    </div>
  );
}
