import type { RecordsLink, ResizableList, SitePage } from "./types";

const ORDERS: RecordsLink = { label: "Orders", href: "/admin/orders" };
const QUOTATIONS: RecordsLink = {
  label: "Quotations",
  href: "/admin/quotations",
};
const CASES: RecordsLink = {
  label: "Medical cases",
  href: "/admin/tourism/cases",
};

const HEADER = { id: "header", label: "Page header", locked: true };

/**
 * My account, the sign-in window, become a seller, search, pay, proposal, invoice
 * and the page-not-found page. The windows open over the home page, from the same
 * addresses the site's own links and emails use.
 */
export const ACCOUNT_PAGES: SitePage[] = [
  {
    id: "account",
    label: "My account",
    group: "My account",
    path: "/account",
    signedIn: true,
    sections: [
      HEADER,
      { id: "profile", label: "Profile", locked: true },
      { id: "security", label: "Security", locked: true },
      // The rest share one column, so each move shows.
      { id: "credit", label: "Medtrade credit" },
      { id: "links", label: "Account links" },
      { id: "recent", label: "Recent orders", records: ORDERS },
    ],
  },
  {
    id: "account/orders",
    label: "My orders",
    group: "My account",
    path: "/account/orders",
    signedIn: true,
    records: ORDERS,
  },
  {
    id: "account/orders/:orderNumber",
    label: "An order",
    group: "My account",
    path: "/account/orders/:orderNumber",
    sample: "accountOrder",
    signedIn: true,
    records: ORDERS,
    sections: [
      HEADER,
      { id: "status", label: "Status and tracking", locked: true },
      { id: "pay", label: "Pay now", locked: true },
      { id: "items", label: "Items", locked: true, records: ORDERS },
      { id: "summary", label: "Summary", locked: true, records: ORDERS },
      { id: "shipping", label: "Shipping address", records: ORDERS },
      { id: "invoice", label: "Invoice link" },
      { id: "help", label: "Cancel or refund" },
      { id: "timeline", label: "Timeline", records: ORDERS },
    ],
  },
  {
    id: "account/quotations",
    label: "My proposal requests",
    group: "My account",
    path: "/account/quotations",
    signedIn: true,
    records: QUOTATIONS,
  },
  {
    id: "account/quotations/:number",
    label: "A proposal request",
    group: "My account",
    path: "/account/quotations/:number",
    sample: "accountQuotation",
    signedIn: true,
    records: QUOTATIONS,
    sections: [
      HEADER,
      { id: "summary", label: "Status and quote", locked: true },
      { id: "proposal", label: "View proposal", locked: true },
      { id: "items", label: "Items", locked: true, records: QUOTATIONS },
      { id: "notes", label: "Your notes" },
    ],
  },
  {
    id: "account/cases",
    label: "My medical cases",
    group: "My account",
    path: "/account/cases",
    signedIn: true,
    records: CASES,
  },
  {
    id: "account/cases/:number",
    label: "A medical case",
    group: "My account",
    path: "/account/cases/:number",
    sample: "accountCase",
    signedIn: true,
    records: CASES,
    sections: [
      HEADER,
      { id: "status", label: "Status", locked: true },
      { id: "quotation", label: "Quotation", locked: true },
      { id: "payment", label: "Pay online", locked: true },
      { id: "checklist", label: "Arrangements" },
    ],
  },
  {
    id: "account/courses",
    label: "My courses",
    group: "My account",
    path: "/account/courses",
    signedIn: true,
    records: { label: "Enrollments", href: "/admin/enrollments" },
  },
  {
    id: "account/software",
    label: "My software",
    group: "My account",
    path: "/account/software",
    signedIn: true,
    records: {
      label: "Software purchases",
      href: "/admin/software-purchases",
    },
  },
  {
    id: "account/wishlist",
    label: "Wishlist",
    group: "My account",
    path: "/account/wishlist",
    signedIn: true,
    records: { label: "Products", href: "/admin/products" },
  },
  {
    id: "sign-in",
    label: "Sign-in window",
    group: "My account",
    path: "/?auth=login",
  },
  {
    id: "sign-in/register",
    label: "Create-account window",
    group: "My account",
    path: "/?auth=register",
  },
  {
    id: "sign-in/forgot",
    label: "Forgot-password window",
    group: "My account",
    path: "/?auth=forgot",
  },
  {
    id: "sign-in/reset",
    label: "New-password window",
    group: "My account",
    // Any token shows the form; it is only checked when the form is sent.
    path: "/?auth=reset&token=preview",
  },
  {
    id: "sign-in/invite",
    label: "Employee invite window",
    group: "My account",
    path: "/?auth=reset&token=preview&invite=1",
  },

  {
    id: "become-a-seller",
    label: "Become a seller",
    group: "Other pages",
    path: "/become-a-seller",
    records: {
      label: "Seller applications",
      href: "/admin/sellers/applications",
    },
    sections: [
      HEADER,
      { id: "benefits", label: "Why sell with us" },
      { id: "apply", label: "Application form", locked: true },
    ],
  },
  {
    id: "search",
    label: "Search",
    group: "Other pages",
    path: "/search",
  },
  {
    id: "pay/:token",
    label: "Pay link",
    group: "Other pages",
    path: "/pay/:token",
    sample: "payLink",
    records: { label: "Online payments", href: "/admin/company/payments" },
  },
  {
    id: "proposal/:token",
    label: "Proposal",
    group: "Other pages",
    path: "/proposal/:token",
    sample: "proposal",
    records: { label: "Sales orders", href: "/admin/company/sales/orders" },
  },
  {
    id: "invoice/:orderNumber",
    label: "Invoice",
    group: "Other pages",
    path: "/invoice/:orderNumber",
    sample: "invoice",
    records: ORDERS,
  },
  {
    id: "not-found",
    label: "Page not found",
    group: "Other pages",
    // The page has no address of its own: any invoice that does not exist shows it.
    path: "/invoice/page-not-found",
  },
];

export const ACCOUNT_LISTS: ResizableList[] = [
  { path: "becomeSeller.benefits.items", item: { title: "", note: "" } },
];
