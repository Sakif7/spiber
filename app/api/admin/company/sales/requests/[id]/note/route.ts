import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { quotationNoteSchema } from "@/lib/schemas/quotation";
import { addQuotationNote } from "@/lib/repositories/quotations.repo";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { guardSales } from "../../../_guard";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const g = await guardSales("sales-request-note", 60);
  if (!g.ok) return g.res;
  const { id } = await params;
  const parsed = await parseJson(req, quotationNoteSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const updated = await addQuotationNote(id, g.actor.sub, parsed.data.body);
  if (!updated) return fail({ code: "not_found" }, 404);
  await writeAudit(
    {
      actorId: g.actor.sub,
      action: "salesRequest.note",
      entityType: "Quotation",
      entityId: id,
    },
    req,
  );
  return ok({ id });
}
