import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";
import { canEditSite } from "@/lib/site-content/edit-mode";
import { proposalResponseSchema } from "@/lib/schemas/quotation";
import { respondToProposal } from "@/lib/services/proposal-response.service";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { logger } from "@/lib/log";

export const dynamic = "force-dynamic";

/** A customer accepting a proposal, or asking for changes. The token is the key. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!rateLimit(`proposal-respond:${clientIp(req)}`, 10, 60_000).ok) {
    return fail({ code: "rate_limited" }, 429);
  }
  // A super admin previewing the website is not the customer.
  if (await canEditSite()) return fail({ code: "preview_only" }, 409);
  const { token } = await params;
  const parsed = await parseJson(req, proposalResponseSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const result = await respondToProposal(token, parsed.data);
  if (!result.ok) {
    return fail({ code: result.code }, result.code === "not_found" ? 404 : 409);
  }
  await writeAudit(
    {
      action: `salesOrder.proposal.${parsed.data.action}`,
      entityType: "SalesOrder",
      entityId: token.slice(0, 8),
      after: { action: parsed.data.action },
    },
    req,
  ).catch((e) => logger.warn("proposal response audit failed", e));
  return ok({ action: parsed.data.action });
}
