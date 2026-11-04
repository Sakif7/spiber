import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { homeSectionsSchema } from "@/lib/schemas/site-content";
import { saveHomeSections } from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, homeSectionsSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  await saveHomeSections(parsed.data.sections, admin);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.home-sections.save",
      entityType: "SiteContent",
      entityId: "data:homeSections",
      after: parsed.data,
    },
    req,
  );
  return ok({});
}
