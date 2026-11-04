import { randomBytes } from "node:crypto";
import { localePath } from "@/lib/i18n/intl-locale";
import { logger } from "@/lib/log";
import { getMailer } from "@/lib/mailer";
import { renderEmail } from "@/lib/mailer/templates/email-layout";
import { formatBDT } from "@/lib/money";
import type { ISalesOrder } from "@/lib/models/salesOrder";
import type { Lean } from "@/lib/models/_shared";
import {
  getSalesOrderByAccessToken,
  recordCustomerResponseIf,
} from "@/lib/repositories/sales.repo";
import { syncRequestStatus } from "@/lib/repositories/quotations.repo";
import type { ProposalResponseInput } from "@/lib/schemas/quotation";
import { advanceLead } from "@/lib/services/sales-lead.service";
import { salesEmails } from "@/lib/services/sales-emails";
import { notifySuperAdmins } from "@/lib/services/notification.service";
import { siteConfig } from "@/lib/site-config";

/**
 * The customer's side of a proposal: a page reached by a token in the email,
 * with no sign-in, showing the version they were sent and letting them accept it
 * or ask for changes. Accepting never raises the invoice: it tells the super
 * admins, and one of them does (owner, 2026-11-04).
 */

export function newCustomerAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

export function proposalPageUrl(access: {
  token: string;
  locale?: string | null;
}): string {
  return `${siteConfig.url}${localePath(access.locale ?? "en", `/proposal/${access.token}`)}`;
}

export type ProposalState =
  /** Nothing to show yet: being drafted, or moved back to be amended. */
  | "preparing"
  | "open"
  /** Sent without a figure, as an equipment offer may be. */
  | "unpriced"
  /** Past its validity: prices move, so it can only be asked about again. */
  | "expired"
  | "accepted"
  | "changes"
  | "invoiced"
  | "closed";

export type ProposalView = {
  state: ProposalState;
  reference: string;
  organisation: string;
  contactName: string;
  version: number | null;
  generatedAt: string | null;
  validUntil: string | null;
  /** Quoted per piece: rates only, so no totals are printed. */
  perPiece: boolean;
  lines: {
    description: string;
    detail: string;
    qty: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
  }[];
  subtotalMinor: number;
  discountMinor: number;
  vatMinor: number;
  deliveryMinor: number;
  totalMinor: number;
  response: { kind: "accepted" | "changes"; at: string } | null;
};

/** The version the customer is answering: the newest one not replaced. */
function currentProposal(order: Lean<ISalesOrder>) {
  return [...order.proposals].reverse().find((p) => !p.supersededAt) ?? null;
}

function validUntilOf(
  proposal: NonNullable<ReturnType<typeof currentProposal>>,
) {
  const days = proposal.snapshot.terms?.validityDays ?? 0;
  if (days <= 0) return null;
  return new Date(new Date(proposal.generatedAt).getTime() + days * 86_400_000);
}

function stateOf(order: Lean<ISalesOrder>): ProposalState {
  if (order.status === "cancelled") return "closed";
  if (order.status === "invoiced" || order.status === "delivered") {
    return "invoiced";
  }
  const proposal = currentProposal(order);
  if (order.status === "draft" || !proposal) return "preparing";
  const response = order.customerResponse;
  if (response?.proposalVersion === proposal.version) {
    if (response.kind === "accepted") return "accepted";
  }
  if (proposal.snapshot.totalMinor <= 0) return "unpriced";
  const validUntil = validUntilOf(proposal);
  if (validUntil && validUntil.getTime() < Date.now()) return "expired";
  return response?.proposalVersion === proposal.version ? "changes" : "open";
}

export async function proposalView(
  token: string,
): Promise<ProposalView | null> {
  const order = await getSalesOrderByAccessToken(token);
  if (!order) return null;
  const proposal = currentProposal(order);
  const state = stateOf(order);
  const snap = proposal?.snapshot;
  const perPiece = snap?.quantityMode === "single";
  const response = order.customerResponse;

  return {
    state,
    reference: order.number,
    organisation: order.leadSnapshot.organisation,
    contactName: order.leadSnapshot.contactName,
    version: proposal?.version ?? null,
    generatedAt: proposal ? new Date(proposal.generatedAt).toISOString() : null,
    validUntil: proposal
      ? (validUntilOf(proposal)?.toISOString() ?? null)
      : null,
    perPiece,
    // Straight from the snapshot: what they were sent, never today's order.
    lines:
      state === "preparing" || state === "closed" || !snap
        ? []
        : snap.items.map((i) => ({
            description: i.description,
            detail: [i.brandOrigin, i.specification]
              .filter(Boolean)
              .join(" · "),
            qty: perPiece ? 1 : i.qty,
            unitPriceMinor: i.unitPriceMinor,
            lineTotalMinor: perPiece ? i.unitPriceMinor : i.lineTotalMinor,
          })),
    subtotalMinor: snap?.subtotalMinor ?? 0,
    discountMinor: snap?.discountMinor ?? 0,
    vatMinor: snap?.vatMinor ?? 0,
    deliveryMinor: snap?.deliveryMinor ?? 0,
    totalMinor: snap?.totalMinor ?? 0,
    response:
      response && response.proposalVersion === proposal?.version
        ? { kind: response.kind, at: new Date(response.at).toISOString() }
        : null,
  };
}

/** Where to reach an order's current proposal PDF: its version, if it has one. */
export async function currentProposalVersion(token: string) {
  const order = await getSalesOrderByAccessToken(token);
  if (!order) return null;
  const proposal = currentProposal(order);
  if (!proposal || order.status === "cancelled") return null;
  return {
    orderId: String(order._id),
    number: order.number,
    version: proposal.version,
  };
}

export type ProposalResponseResult =
  | { ok: true }
  | {
      ok: false;
      code: "not_found" | "not_open" | "expired" | "no_price";
    };

export async function respondToProposal(
  token: string,
  input: ProposalResponseInput,
): Promise<ProposalResponseResult> {
  const order = await getSalesOrderByAccessToken(token);
  if (!order) return { ok: false, code: "not_found" };
  const proposal = currentProposal(order);
  if (!proposal) return { ok: false, code: "not_open" };

  if (
    order.status !== "proposal_generated" &&
    order.status !== "proposal_returned"
  ) {
    return { ok: false, code: "not_open" };
  }
  if (input.action === "accept") {
    if (proposal.snapshot.totalMinor <= 0) {
      return { ok: false, code: "no_price" };
    }
    // Prices move: an offer past its date can only be asked about again.
    const validUntil = validUntilOf(proposal);
    if (validUntil && validUntil.getTime() < Date.now()) {
      return { ok: false, code: "expired" };
    }
  }

  const accepted = input.action === "accept";
  const who = input.name?.trim() || order.leadSnapshot.contactName;
  const moved = await recordCustomerResponseIf(
    String(order._id),
    {
      kind: accepted ? "accepted" : "changes",
      proposalVersion: proposal.version,
      totalMinor: proposal.snapshot.totalMinor,
      name: input.name?.trim() || null,
      note: input.note?.trim() || null,
      at: new Date(),
    },
    order.status,
    accepted
      ? `${who} accepted proposal v${proposal.version} online`
      : `${who} asked for changes to proposal v${proposal.version}: ${input.note?.trim()}`,
  );
  if (!moved) return { ok: false, code: "not_open" };

  await afterResponse(moved, accepted, proposal.version, input.note);
  return { ok: true };
}

/** Best effort, like every side effect here: the answer is already recorded. */
async function afterResponse(
  order: Lean<ISalesOrder>,
  accepted: boolean,
  version: number,
  note?: string,
) {
  const id = String(order._id);
  const organisation = order.leadSnapshot.organisation;
  const money = formatBDT(order.customerResponse?.totalMinor ?? 0, "en");
  const orderUrl = `${siteConfig.url}/admin/company/sales/orders/${id}`;
  await Promise.allSettled([
    advanceLead(String(order.leadId), "negotiating"),
    order.sourceRequest?.id
      ? syncRequestStatus(order.sourceRequest.id, "proposal_returned")
      : Promise.resolve(),
    notifySuperAdmins({
      type: accepted ? "sales.proposal.accepted" : "sales.proposal.changes",
      severity: accepted ? "success" : "warning",
      title: accepted
        ? `${organisation} accepted proposal ${order.number}`
        : `${organisation} asked for changes to ${order.number}`,
      body: accepted
        ? `${money}. Ready to invoice.`
        : (note?.trim() ?? "See the order's history."),
      href: `/admin/company/sales/orders/${id}`,
      entity: { kind: "SalesOrder", id, ref: order.number },
    }),
    salesEmails().then(({ teamInbox }) => {
      const built = renderEmail({
        accent: "teal",
        preheader: accepted
          ? "A customer accepted a proposal online."
          : "A customer asked for changes to a proposal.",
        eyebrow: accepted ? "Proposal accepted" : "Changes requested",
        heading: accepted
          ? `${organisation} accepted ${order.number}`
          : `${organisation} asked for changes`,
        paragraphs: accepted
          ? [
              `They accepted version ${version} at ${money}. Check it and create the invoice.`,
            ]
          : [note?.trim() ?? ""],
        button: { label: "Open the sales order", url: orderUrl },
      });
      return getMailer().send({
        to: teamInbox,
        subject: accepted
          ? `Proposal accepted: ${organisation} (${order.number})`
          : `Changes requested: ${organisation} (${order.number})`,
        html: built.html,
        text: built.text,
        attachments: built.attachments,
      });
    }),
  ]).then((results) => {
    for (const r of results) {
      if (r.status === "rejected") {
        logger.warn("proposal response side effect failed", r.reason);
      }
    }
  });
}
