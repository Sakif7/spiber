import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requestConvertSchema } from "@/lib/schemas/quotation";
import { createOrderFromRequest } from "@/lib/services/sales-request.service";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { guardSales } from "../../../_guard";

/** Raise the sales order for a website request, for the lead a person chose. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const g = await guardSales("sales-request-convert", 30);
  if (!g.ok) return g.res;
  const { id } = await params;
  const parsed = await parseJson(req, requestConvertSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const result = await createOrderFromRequest(id, parsed.data, g.actor);
  if (!result.ok) {
    const status =
      result.code === "not_found" || result.code === "lead_not_found"
        ? 404
        : 409;
    return fail(
      {
        code: result.code,
        message:
          result.code === "already_converted"
            ? "This request already has a sales order."
            : undefined,
        details: result.orderId ? { orderId: result.orderId } : undefined,
      },
      status,
    );
  }
  await writeAudit(
    {
      actorId: g.actor.sub,
      action: "salesRequest.convert",
      entityType: "Quotation",
      entityId: id,
      after: { ...parsed.data, orderId: result.orderId },
    },
    req,
  );
  return ok({ orderId: result.orderId });
}
