"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Placeholder } from "@/components/ui/placeholder";
import { QtyStepper } from "./qty-stepper";
import { useQuoteList } from "./use-quote-list";

/**
 * The items waiting for a proposal, as rows matching the cart's. No price: that
 * is the reason they are here. On the cart page and the request form alike.
 */
export function ProposalLines() {
  const t = useTranslations("quotation");
  const { list, update, remove } = useQuoteList();
  const items = list?.items ?? [];

  return (
    <ul
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gap: "var(--s-4)",
      }}
    >
      {items.map((it) => (
        <li
          key={`${it.productId}:${it.variantId ?? ""}`}
          style={{
            display: "grid",
            gridTemplateColumns: "72px 1fr auto",
            gap: "var(--s-4)",
            alignItems: "center",
            padding: "var(--s-4)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--r-lg)",
            background: "var(--color-surface)",
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              position: "relative",
              borderRadius: "var(--r-sm)",
              overflow: "hidden",
              background: "var(--color-surface-2)",
            }}
          >
            {it.image ? (
              <Image
                src={it.image}
                alt={it.name}
                fill
                sizes="72px"
                style={{ objectFit: "cover" }}
              />
            ) : (
              <Placeholder
                label={it.name}
                tone="teal"
                style={{ position: "absolute", inset: 0 }}
              />
            )}
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              minWidth: 0,
            }}
          >
            <Link
              href={`/medtrade/product/${it.slug}`}
              style={{ fontWeight: 600, color: "var(--color-text-strong)" }}
            >
              {it.name}
            </Link>
            <span
              style={{
                fontSize: "var(--fs-caption)",
                color: "var(--color-text-muted)",
              }}
            >
              {it.variantLabel ? `${it.variantLabel} · ` : ""}
              {it.sku}
            </span>
            <span style={{ color: "var(--color-brand-deep)" }}>
              {t("priceOnRequest")}
            </span>
            <QtyStepper
              value={it.qty}
              max={9999}
              onChange={(qty) =>
                update.mutate({
                  productId: it.productId,
                  variantId: it.variantId,
                  qty,
                })
              }
            />
          </div>
          <button
            type="button"
            onClick={() =>
              remove.mutate({
                productId: it.productId,
                variantId: it.variantId,
              })
            }
            style={{
              background: "none",
              border: 0,
              color: "var(--color-text-muted)",
              cursor: "pointer",
              fontSize: "var(--fs-small)",
              textDecoration: "underline",
            }}
          >
            {t("remove")}
          </button>
        </li>
      ))}
    </ul>
  );
}
