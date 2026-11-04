import { z } from "zod";
import { isDistrictId } from "@/lib/bd/districts";
import { routing } from "@/i18n/routing";

/**
 * A Medtrade proposal request. Products with no price or no stock cannot be
 * bought at checkout, so a buyer adds them to the cart and asks for a proposal
 * (guest or signed-in). It waits in Company › Sales › Requests until a super
 * admin turns it into a sales order for a lead; from then on its status follows
 * that order. Older requests carry a typed quote instead (`quote`).
 */

export const quotationStatusEnum = z.enum([
  "new",
  "quoted",
  "negotiating",
  "won",
  "lost",
]);
export type QuotationStatus = z.infer<typeof quotationStatusEnum>;

/** How a request reads in the admin; its status follows the sales order. */
export const REQUEST_STATUS_LABEL: Record<QuotationStatus, string> = {
  new: "New",
  quoted: "Proposal sent",
  negotiating: "Customer answered",
  won: "Invoiced",
  lost: "Closed",
};

/** Allowed status transitions enforced by the quotation service. */
export const QUOTATION_TRANSITIONS: Record<QuotationStatus, QuotationStatus[]> =
  {
    new: ["quoted", "lost"],
    quoted: ["negotiating", "won", "lost"],
    negotiating: ["won", "lost"],
    won: [],
    lost: ["new", "negotiating"], // allow reopening a closed request
  };

export const quotationItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).nullable().optional(),
  quantity: z.number().int().positive().max(99999),
});
export type QuotationItemInput = z.infer<typeof quotationItemSchema>;

/**
 * Public submit (rate-limited). Contact fields are auto-filled for signed-in
 * users by the route; guests provide them. The route fills `requesterId`.
 */
export const quotationCreateSchema = z.object({
  contact: z.object({
    name: z.string().min(1).max(120),
    email: z.preprocess(
      (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
      z.email(),
    ),
    // Everything a lead needs: this request becomes one when staff confirm it.
    organization: z.string().trim().min(1, "is required").max(160),
    phone: z.string().trim().min(6, "is required").max(40),
    designation: z.string().trim().max(120).optional(),
    department: z.string().trim().max(160).optional(),
  }),
  items: z.array(quotationItemSchema).min(1).max(100),
  deliveryLocation: z.object({
    address: z.string().trim().min(1, "is required").max(400),
    /** One of the 64 districts; the label is looked up on the way in. */
    areaId: z.string().refine(isDistrictId, "pick a district"),
    city: z.string().trim().max(100).optional(),
  }),
  timeline: z.string().max(120).optional(),
  notes: z.string().max(5000).optional(),
  /** The language they asked in, for the links we send back. */
  locale: z.enum(routing.locales).optional(),
});
export type QuotationCreateInput = z.infer<typeof quotationCreateSchema>;

// ---- Admin actions ----
export const quotationNoteSchema = z.object({
  body: z.string().min(1).max(5000),
});
export type QuotationNoteInput = z.infer<typeof quotationNoteSchema>;

export const quotationTransitionSchema = z.object({
  to: quotationStatusEnum,
  note: z.string().max(1000).optional(),
});
export type QuotationTransitionInput = z.infer<
  typeof quotationTransitionSchema
>;

/** Turning a request into a sales order. */
export const requestConvertSchema = z.object({
  leadId: z.string().regex(/^[0-9a-fA-F]{24}$/, "must be an id"),
  kind: z.enum(["consumables", "equipment"]),
});
export type RequestConvertInput = z.infer<typeof requestConvertSchema>;

/** A customer answering a proposal on its page. */
export const proposalResponseSchema = z
  .object({
    action: z.enum(["accept", "changes"]),
    name: z.string().trim().max(120).optional(),
    note: z.string().trim().max(2000).optional(),
  })
  .refine((v) => v.action !== "changes" || Boolean(v.note), {
    message: "say what should change",
    path: ["note"],
  });
export type ProposalResponseInput = z.infer<typeof proposalResponseSchema>;
