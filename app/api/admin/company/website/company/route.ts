import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { companyDetailsSchema } from "@/lib/schemas/site-content";
import {
  getEditorCompany,
  saveCompanyDetails,
} from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  return ok(await getEditorCompany());
}

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, companyDetailsSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);
  await saveCompanyDetails(parsed.data, admin);
  return ok({ saved: true });
}
