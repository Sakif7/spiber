import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { companyDetailsSchema } from "@/lib/schemas/site-content";
import { saveCompanyDetails } from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, companyDetailsSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  await saveCompanyDetails(parsed.data, admin);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.company.save",
      entityType: "SiteContent",
      entityId: "data:company",
      after: parsed.data,
    },
    req,
  );
  return ok({});
}
