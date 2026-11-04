import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { quotationTransitionSchema } from "@/lib/schemas/quotation";
import { transitionQuotation } from "@/lib/services/quotation.service";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { guardSales } from "../../../_guard";

/** Close a request that goes nowhere, or reopen one closed by mistake. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const g = await guardSales("sales-request-status", 60);
  if (!g.ok) return g.res;
  const { id } = await params;
  const parsed = await parseJson(req, quotationTransitionSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const result = await transitionQuotation(id, parsed.data.to, {
    note: parsed.data.note,
    actorId: g.actor.sub,
  });
  if (!result.ok) {
    return fail({ code: result.code }, result.code === "not_found" ? 404 : 409);
  }
  await writeAudit(
    {
      actorId: g.actor.sub,
      action: `salesRequest.${parsed.data.to}`,
      entityType: "Quotation",
      entityId: id,
      after: { to: parsed.data.to },
    },
    req,
  );
  return ok({ status: parsed.data.to });
}
