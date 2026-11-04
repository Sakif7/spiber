import type { RecordsLink, ResizableList, SitePage } from "./types";

const MEDTRADE_PRODUCTS: RecordsLink = {
  label: "Medtrade products",
  href: "/admin/products",
};
const MEDTRADE_CATEGORIES: RecordsLink = {
  label: "Medtrade categories",
  href: "/admin/categories",
};
const KART_PRODUCTS: RecordsLink = {
  label: "Kart products",
  href: "/admin/marketplace/products",
};
const KART_CATEGORIES: RecordsLink = {
  label: "Kart categories",
  href: "/admin/marketplace/categories",
};
const KART_BANNERS: RecordsLink = {
  label: "Kart banners",
  href: "/admin/marketplace/banners",
};
const KART_REVIEWS: RecordsLink = {
  label: "Reviews",
  href: "/admin/marketplace/reviews",
};
const BRANDS: RecordsLink = { label: "Brands", href: "/admin/brands" };
const SELLERS: RecordsLink = { label: "Sellers", href: "/admin/sellers" };
const ORDERS: RecordsLink = { label: "Orders", href: "/admin/orders" };

const MEDTRADE = "Medtrade";
const KART = "Spiber Kart";

/** Medtrade, Spiber Kart, cart and checkout. */
export const COMMERCE_PAGES: SitePage[] = [
  // ── Medtrade ───────────────────────────────────────────────────────────
  {
    id: "medtrade",
    label: "Medtrade",
    group: MEDTRADE,
    path: "/medtrade",
    records: MEDTRADE_PRODUCTS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      {
        id: "listing",
        label: "Products and filters",
        locked: true,
        records: MEDTRADE_PRODUCTS,
      },
    ],
  },
  {
    id: "medtrade/:category",
    label: "Medtrade: a category",
    group: MEDTRADE,
    path: "/medtrade/:category",
    sample: "medtradeCategory",
    records: MEDTRADE_CATEGORIES,
    sections: [
      {
        id: "header",
        label: "Page header",
        locked: true,
        records: MEDTRADE_CATEGORIES,
      },
      {
        id: "listing",
        label: "Products and filters",
        locked: true,
        records: MEDTRADE_PRODUCTS,
      },
    ],
  },
  {
    id: "medtrade/product/:slug",
    label: "Medtrade: a product",
    group: MEDTRADE,
    path: "/medtrade/product/:slug",
    sample: "medtradeProduct",
    records: MEDTRADE_PRODUCTS,
    sections: [
      { id: "breadcrumb", label: "Breadcrumb", locked: true },
      {
        id: "details",
        label: "Photos, price and buying",
        locked: true,
        records: MEDTRADE_PRODUCTS,
      },
      {
        id: "overview",
        label: "Overview and specifications",
        records: MEDTRADE_PRODUCTS,
      },
      {
        id: "related",
        label: "You may also like",
        records: MEDTRADE_PRODUCTS,
      },
      { id: "recent", label: "Recently viewed" },
    ],
  },
  {
    id: "medtrade/cart",
    label: "Medtrade: cart",
    group: MEDTRADE,
    path: "/medtrade/cart",
  },
  {
    id: "medtrade/checkout",
    label: "Medtrade: checkout",
    group: MEDTRADE,
    path: "/medtrade/checkout",
  },
  {
    id: "medtrade/quote",
    label: "Medtrade: request a proposal",
    group: MEDTRADE,
    path: "/medtrade/quote",
  },
  {
    id: "medtrade/credit-facility",
    label: "Medtrade: credit facility",
    group: MEDTRADE,
    path: "/medtrade/credit-facility",
  },
  {
    id: "medtrade/order/:orderNumber",
    label: "Medtrade: order confirmation",
    group: MEDTRADE,
    path: "/medtrade/order/:orderNumber",
    sample: "medtradeOrder",
    records: ORDERS,
  },

  // ── Spiber Kart ────────────────────────────────────────────────────────
  {
    id: "kart",
    label: "Spiber Kart",
    group: KART,
    path: "/kart",
    records: KART_PRODUCTS,
    sections: [
      {
        id: "shopNav",
        label: "Shop menu",
        locked: true,
        records: KART_CATEGORIES,
      },
      {
        id: "hero",
        label: "Hero banners",
        locked: true,
        records: KART_BANNERS,
      },
      { id: "brands", label: "Top brands", records: BRANDS },
      { id: "promo", label: "Limited-time offer", records: KART_BANNERS },
      { id: "bestSellers", label: "Best sellers", records: KART_PRODUCTS },
      { id: "priceCheck", label: "Price check", records: KART_PRODUCTS },
      { id: "comingSoon", label: "Shown while there are no products" },
      { id: "help", label: "Help and services" },
      { id: "newsletter", label: "Newsletter" },
    ],
  },
  {
    id: "kart/shop",
    label: "Kart: all products",
    group: KART,
    path: "/kart/shop",
    records: KART_PRODUCTS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      {
        id: "listing",
        label: "Products and filters",
        locked: true,
        records: KART_PRODUCTS,
      },
    ],
  },
  {
    id: "kart/brands",
    label: "Kart: brands",
    group: KART,
    path: "/kart/brands",
    records: BRANDS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      { id: "brands", label: "All brands", locked: true, records: BRANDS },
    ],
  },
  {
    id: "kart/search",
    label: "Kart: search results",
    group: KART,
    path: "/kart/search",
    records: KART_PRODUCTS,
    sections: [
      { id: "header", label: "Page header", locked: true },
      {
        id: "listing",
        label: "Products and filters",
        locked: true,
        records: KART_PRODUCTS,
      },
    ],
  },
  {
    id: "kart/category/:slug",
    label: "Kart: a category",
    group: KART,
    path: "/kart/category/:slug",
    sample: "kartCategory",
    records: KART_CATEGORIES,
    sections: [
      {
        id: "header",
        label: "Page header",
        locked: true,
        records: KART_CATEGORIES,
      },
      {
        id: "listing",
        label: "Products and filters",
        locked: true,
        records: KART_PRODUCTS,
      },
    ],
  },
  {
    id: "kart/product/:slug",
    label: "Kart: a product",
    group: KART,
    path: "/kart/product/:slug",
    sample: "kartProduct",
    records: KART_PRODUCTS,
    sections: [
      { id: "breadcrumb", label: "Breadcrumb", locked: true },
      {
        id: "details",
        label: "Photos, price and buying",
        locked: true,
        records: KART_PRODUCTS,
      },
      {
        id: "overview",
        label: "Overview and specifications",
        records: KART_PRODUCTS,
      },
      { id: "reviews", label: "Reviews", records: KART_REVIEWS },
      { id: "related", label: "More products", records: KART_PRODUCTS },
      { id: "recent", label: "Recently viewed" },
    ],
  },
  {
    id: "kart/seller/:slug",
    label: "Kart: a seller's store",
    group: KART,
    path: "/kart/seller/:slug",
    sample: "kartSeller",
    records: SELLERS,
    sections: [
      { id: "header", label: "Page header", locked: true, records: SELLERS },
      {
        id: "store",
        label: "Store profile and products",
        locked: true,
        records: KART_PRODUCTS,
      },
    ],
  },
  {
    id: "kart/cart",
    label: "Kart: cart",
    group: KART,
    path: "/kart/cart",
  },
  {
    id: "kart/checkout",
    label: "Kart: checkout",
    group: KART,
    path: "/kart/checkout",
  },
  {
    id: "kart/returns",
    label: "Kart: returns policy",
    group: KART,
    path: "/kart/returns",
  },
  {
    id: "kart/request-product",
    label: "Kart: request a product",
    group: KART,
    path: "/kart/request-product",
  },
  {
    id: "kart/order/:orderNumber",
    label: "Kart: order confirmation",
    group: KART,
    path: "/kart/order/:orderNumber",
    sample: "kartOrder",
    records: ORDERS,
  },
];

export const COMMERCE_LISTS: ResizableList[] = [
  // Kart's quick links under the header. `icon` names one in shop-nav.tsx.
  {
    path: "marketplace.shopNav.quickLinks",
    item: { label: "", href: "", icon: "" },
  },
  // Medtrade › Credit facility: how it works.
  { path: "credit.steps", item: "" },
  // Kart › Returns policy. `body` holds one paragraph per line.
  { path: "returns.sections", item: { title: "", body: "" } },
  // The cards under a product's buy box, on both storefronts.
  { path: "shop.product.trust", item: { title: "", note: "" } },
];
