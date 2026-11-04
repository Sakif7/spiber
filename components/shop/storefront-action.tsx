"use client";

import { usePathname } from "@/i18n/navigation";
import { CartButton } from "./cart-button";
import { useQuoteList } from "./use-quote-list";

/** Medtrade's one cart holds what can be bought and what needs a proposal. */
function MedtradeCartButton() {
  const { count } = useQuoteList();
  return <CartButton storefront="instruments" extraCount={count} />;
}

/**
 * Header action that adapts to the current storefront:
 *  - /medtrade/* → the Medtrade cart, counting both kinds of item
 *  - /kart/* → shopping cart (CartButton)
 *  - everywhere else → nothing (no shopping affordance on corporate pages)
 *
 * `usePathname` (from next-intl) is locale-stripped and stable on the client,
 * so only the relevant queries fire per route — and there's no hydration
 * mismatch.
 */
export function StorefrontAction() {
  const pathname = usePathname();
  if (pathname.startsWith("/medtrade")) {
    return <MedtradeCartButton />;
  }
  if (pathname.startsWith("/kart")) return <CartButton />;
  return null;
}
