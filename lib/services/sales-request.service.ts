import { logger } from "@/lib/log";
import { connectToDatabase } from "@/lib/db/connect";
import { Product, type IProduct } from "@/lib/models/product";
import type { IQuotation } from "@/lib/models/quotation";
import type { Lean } from "@/lib/models/_shared";
import {
  addSalesOrderActivity,
  findLeadsByContact,
  getSalesLeadById,
  getSalesOrderById,
  leadCodeTaken,
  salesLineDetails,
  updateSalesOrder,
} from "@/lib/repositories/sales.repo";
import {
  getQuotationByIdLean,
  linkRequestToOrderIf,
} from "@/lib/repositories/quotations.repo";
import { isStockTracked, unitAvailable } from "@/lib/inventory/tracking";
import { localize } from "@/lib/schemas/localized";
import type { RequestConvertInput } from "@/lib/schemas/quotation";
import { suggestLeadCode } from "@/lib/schemas/sales-lead";
import type { SalesOrderItemInput } from "@/lib/schemas/sales-order";
import { newCustomerAccessToken } from "@/lib/services/proposal-response.service";
import { advanceLead } from "@/lib/services/sales-lead.service";
import {
  createOrder,
  transitionOrder,
  type Actor,
} from "@/lib/services/sales-order.service";
import { getMedtradeCommerceSettings } from "@/lib/services/shop-settings.service";

/**
 * Turning a website proposal request into a sales order.
 *
 * The lead is confirmed by a person, not created on submit (owner, 2026-11-04):
 * the form is public, and a lead's client code goes into every invoice number.
 * So the request page offers the leads that look like this contact, or a new
 * one filled in from what the customer typed, and only then raises the order.
 */

export type LeadMatch = {
  id: string;
  organisation: string;
  code: string;
  contactName: string;
  /** Which of the customer's details it shares. */
  matchedBy: ("phone" | "email" | "name")[];
};

const lastTen = (s?: string | null) => (s ?? "").replace(/\D/g, "").slice(-10);

const squeeze = (s?: string | null) =>
  (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** Existing clients this request could belong to, strongest match first. */
export async function leadMatchesFor(
  q: Lean<IQuotation>,
): Promise<LeadMatch[]> {
  const leads = await findLeadsByContact({
    phone: q.contact.phone,
    email: q.contact.email,
    organisation: q.contact.organization,
  });
  const phone = lastTen(q.contact.phone);
  return leads
    .map((l) => {
      const matchedBy: LeadMatch["matchedBy"] = [];
      if (phone && lastTen(l.phone) === phone) matchedBy.push("phone");
      if (l.email && l.email === q.contact.email) matchedBy.push("email");
      if (squeeze(l.organisation) === squeeze(q.contact.organization)) {
        matchedBy.push("name");
      }
      return {
        id: String(l._id),
        organisation: l.organisation,
        code: l.code,
        contactName: l.contactName,
        matchedBy,
      };
    })
    .sort((a, b) => b.matchedBy.length - a.matchedBy.length);
}

/** The suggested code, with a number on the end if it is already somebody's. */
async function freeLeadCode(organisation: string): Promise<string> {
  const base = suggestLeadCode(organisation);
  if (!(await leadCodeTaken(base))) return base;
  for (let n = 2; n < 100; n++) {
    const code = `${base.slice(0, 7)}${n}`.slice(0, 8);
    if (!(await leadCodeTaken(code))) return code;
  }
  return base;
}

/** What the new-lead form starts with: what the customer typed, mapped across. */
export async function leadDraftFor(q: Lean<IQuotation>) {
  const organisation = q.contact.organization ?? "";
  const where = q.deliveryLocation;
  const inAddress = (part?: string) =>
    !part || (where.address ?? "").toLowerCase().includes(part.toLowerCase());
  const address = [
    where.address,
    inAddress(where.city) ? null : where.city,
    inAddress(where.district) ? null : where.district,
  ]
    .filter(Boolean)
    .join(", ");
  const names = q.items
    .map((i) => localize(i.productSnapshot.name, "en"))
    .join(", ");
  return {
    organisation,
    code: await freeLeadCode(organisation),
    contactName: q.contact.name,
    phone: q.contact.phone ?? "",
    email: q.contact.email,
    address,
    area: where.areaId ?? "",
    sourceEmployeeId: "",
    sourceName: "Website: Medtrade",
    // Medtrade's price-on-request range is equipment; staff can change it.
    reasons: ["equipment" as const],
    reasonNote: `${q.quotationNumber}: ${names}`.slice(0, 500),
    addresseeTitle: q.contact.designation ?? "",
    addresseeDept: q.contact.department ?? "",
    remark: (q.notes ?? "").slice(0, 2000),
  };
}

/**
 * The order's lines, one per item requested.
 *
 * A product we hold stock of stays a catalogue line, which reserves that stock
 * at invoicing. Everything else is an external line: there is nothing to
 * reserve, and a catalogue line with no stock would refuse the invoice. Prices
 * start at today's list price where there is one and at nothing where there is
 * not; a person types the day's figure before anything goes out.
 */
async function linesFor(
  q: Lean<IQuotation>,
  kind: RequestConvertInput["kind"],
): Promise<SalesOrderItemInput[]> {
  await connectToDatabase();
  const ids = q.items.map((i) => String(i.productId));
  const [products, details] = await Promise.all([
    Product.find({ _id: { $in: ids } })
      .lean<Lean<IProduct>[]>()
      .exec(),
    salesLineDetails(ids),
  ]);
  const byId = new Map(products.map((p) => [String(p._id), p]));

  return q.items.map((item, i) => {
    const id = String(item.productId);
    const p = byId.get(id);
    const d = details.get(id);
    const variantId = item.variantId ?? null;
    const variant = variantId
      ? p?.variants?.find((v) => v.id === variantId)
      : undefined;
    const label = (item.productSnapshot.variantOptions ?? [])
      .map((o) => o.value)
      .join(" · ");
    const name = d?.description || localize(item.productSnapshot.name, "en");
    const available = p ? (unitAvailable(p, variantId) ?? 0) : 0;
    const fromStock = Boolean(p && isStockTracked(p) && available > 0);
    return {
      kind: fromStock ? ("inventory" as const) : ("external" as const),
      ...(fromStock ? { productId: id, variantId } : {}),
      // Equipment is one machine per paper; the rest list under it.
      ...(kind === "equipment"
        ? { role: i === 0 ? ("machine" as const) : ("accessory" as const) }
        : {}),
      sku: variant?.sku ?? item.productSnapshot.sku,
      description: (label ? `${name} · ${label}` : name).slice(0, 300),
      brandOrigin: d?.brandOrigin ?? "",
      specification: (d?.specification ?? "").slice(0, 300),
      manufacturer: d?.brand ?? "",
      origin: d?.origin ?? "",
      unit: "pcs",
      unitPriceMinor: variant?.priceMinorOverride ?? p?.priceMinor ?? 0,
      unitCostMinor: d?.costPriceMinor ?? null,
      qty: item.quantity,
    };
  });
}

export type ConvertResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      code: "not_found" | "lead_not_found" | "already_converted" | "failed";
      orderId?: string;
    };

export async function createOrderFromRequest(
  requestId: string,
  input: RequestConvertInput,
  actor: Actor,
): Promise<ConvertResult> {
  const q = await getQuotationByIdLean(requestId);
  if (!q) return { ok: false, code: "not_found" };

  // A cancelled order can be replaced; a live one is already the answer.
  if (q.salesOrderId) {
    const current = await getSalesOrderById(String(q.salesOrderId));
    if (current && current.status !== "cancelled") {
      return {
        ok: false,
        code: "already_converted",
        orderId: String(current._id),
      };
    }
  }
  const lead = await getSalesLeadById(input.leadId);
  if (!lead) return { ok: false, code: "lead_not_found" };

  const commerce = await getMedtradeCommerceSettings().catch(() => null);
  const created = await createOrder(
    {
      leadId: input.leadId,
      kind: input.kind,
      items: await linesFor(q, input.kind),
      discountMinor: 0,
      vatRateBp: commerce?.vatRateBp ?? 0,
      aitRateBp: commerce?.aitRateBp ?? 0,
      note: q.notes?.slice(0, 2000),
    },
    actor,
  );
  if (!created.ok) {
    logger.warn("request: could not raise the order", created.code);
    return {
      ok: false,
      code: created.code === "lead_not_found" ? "lead_not_found" : "failed",
    };
  }
  const orderId = String(created.data._id);

  const linked = await linkRequestToOrderIf(
    requestId,
    q.salesOrderId,
    orderId,
    input.leadId,
  );
  if (!linked) {
    // Someone else raised one at the same moment. Theirs stands.
    await transitionOrder(orderId, "cancelled", actor, {
      note: `Duplicate: ${q.quotationNumber} had already become an order`,
    }).catch((e) => logger.warn("could not cancel a duplicate order", e));
    const again = await getQuotationByIdLean(requestId);
    return {
      ok: false,
      code: "already_converted",
      orderId: again?.salesOrderId ? String(again.salesOrderId) : undefined,
    };
  }

  await updateSalesOrder(orderId, {
    sourceRequest: { id: q._id, number: q.quotationNumber },
    customerAccess: {
      token: newCustomerAccessToken(),
      locale: q.locale ?? "en",
      createdAt: new Date(),
    },
  });
  await addSalesOrderActivity(orderId, {
    authorId: actor.sub,
    body: `Raised from website request ${q.quotationNumber}`,
  });
  await advanceLead(input.leadId, "contacted").catch(() => null);

  return { ok: true, orderId };
}
