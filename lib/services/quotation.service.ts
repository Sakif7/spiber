import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { Product, type IProduct } from "@/lib/models/product";
import type { Lean } from "@/lib/models/_shared";
import { type IQuotation, type IQuotationItem } from "@/lib/models/quotation";
import {
  createQuotation as repoCreateQuotation,
  getQuotationById,
} from "@/lib/repositories/quotations.repo";
import { getMailer } from "@/lib/mailer";
import {
  renderEmail,
  type EmailDetailRow,
} from "@/lib/mailer/templates/email-layout";
import { siteConfig } from "@/lib/site-config";
import { logger } from "@/lib/log";
import { quotationNumber } from "@/lib/ids";
import { districtLabel } from "@/lib/bd/districts";
import { notifySuperAdmins } from "./notification.service";
import {
  QUOTATION_TRANSITIONS,
  type QuotationCreateInput,
  type QuotationStatus,
} from "@/lib/schemas/quotation";

export type CreateQuotationResult =
  | { ok: true; quotation: IQuotation }
  | { ok: false; code: "empty" | "product_unavailable" };

/** Build immutable item snapshots from current Instruments products. */
async function buildItems(
  inputItems: QuotationCreateInput["items"],
): Promise<IQuotationItem[] | null> {
  await connectToDatabase();
  const ids = inputItems.map((i) => i.productId);
  const products = await Product.find({
    _id: { $in: ids },
    storefront: "instruments",
    deletedAt: null,
  })
    .lean<Lean<IProduct>[]>()
    .exec();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items: IQuotationItem[] = [];
  for (const it of inputItems) {
    const p = byId.get(it.productId);
    if (!p) return null;
    const variantId = it.variantId ?? null;
    const variant = variantId
      ? p.variants?.find((v) => v.id === variantId)
      : undefined;
    if (variantId && !variant) return null;
    items.push({
      productId: p._id,
      variantId,
      productSnapshot: {
        name: p.name,
        sku: variant?.sku ?? p.sku,
        slug: p.slug,
        image: variant?.image ?? p.images[0],
        variantOptions: variant?.options ?? [],
        priceMinor: variant?.priceMinorOverride ?? p.priceMinor ?? null,
        floorPriceMinor: p.floorPriceMinor ?? null,
      },
      quantity: it.quantity,
    });
  }
  return items;
}

export async function createQuotation(
  input: QuotationCreateInput,
  requesterId?: string,
): Promise<CreateQuotationResult> {
  await connectToDatabase();
  if (input.items.length === 0) return { ok: false, code: "empty" };
  const items = await buildItems(input.items);
  if (!items) return { ok: false, code: "product_unavailable" };

  const doc = await repoCreateQuotation({
    quotationNumber: quotationNumber(),
    requesterId: requesterId ? new mongoose.Types.ObjectId(requesterId) : null,
    contact: input.contact,
    items,
    deliveryLocation: {
      ...input.deliveryLocation,
      district:
        districtLabel(input.deliveryLocation.areaId) ??
        input.deliveryLocation.areaId,
    },
    timeline: input.timeline,
    notes: input.notes,
    locale: input.locale ?? null,
    status: "new",
    quote: null,
    activity: [],
    attachments: [],
  });
  await sendQuotationAck(doc.toObject()).catch((e) =>
    logger.warn("quotation ack email failed", e),
  );
  await notifySuperAdmins({
    type: "quotation.submitted",
    severity: "info",
    title: `New proposal request ${doc.quotationNumber}`,
    body: `${items.length} item(s) · ${input.contact.organization}`,
    href: `/admin/company/sales/requests/${String(doc._id)}`,
    entity: {
      kind: "QuotationRequest",
      id: String(doc._id),
      ref: doc.quotationNumber,
    },
  });
  return { ok: true, quotation: doc.toObject() };
}

export type QuotationTransitionResult =
  | { ok: true; quotation: IQuotation }
  | { ok: false; code: "not_found" | "invalid_transition" };

export async function transitionQuotation(
  id: string,
  to: QuotationStatus,
  opts: { note?: string; actorId?: string } = {},
): Promise<QuotationTransitionResult> {
  await connectToDatabase();
  const quotation = await getQuotationById(id);
  if (!quotation) return { ok: false, code: "not_found" };
  if (!QUOTATION_TRANSITIONS[quotation.status].includes(to)) {
    return { ok: false, code: "invalid_transition" };
  }
  quotation.status = to;
  if (opts.note && opts.actorId) {
    quotation.activity.push({
      authorId: new mongoose.Types.ObjectId(opts.actorId),
      body: opts.note,
      at: new Date(),
    });
  }
  await quotation.save();
  return { ok: true, quotation: quotation.toObject() };
}

async function sendQuotationAck(quotation: IQuotation) {
  const rows: EmailDetailRow[] = [
    { label: "Reference", value: quotation.quotationNumber },
    { label: "Items", value: String(quotation.items.length) },
    {
      label: "Deliver to",
      value: quotation.deliveryLocation.city
        ? `${quotation.deliveryLocation.city}, ${quotation.deliveryLocation.district}`
        : quotation.deliveryLocation.district,
    },
  ];
  const built = renderEmail({
    accent: "teal",
    preheader: "We've received your request and will send a proposal shortly.",
    eyebrow: "Request received",
    heading: "Thanks for your proposal request",
    paragraphs: [
      `Thanks for your interest in ${siteConfig.brand} Medtrade. Our team will check today's prices and availability and send you a proposal shortly.`,
    ],
    details: { title: "Your request", rows },
  });
  await getMailer().send({
    to: quotation.contact.email,
    subject: `We received your proposal request ${quotation.quotationNumber}`,
    html: built.html,
    text: built.text,
    attachments: built.attachments,
  });
}
