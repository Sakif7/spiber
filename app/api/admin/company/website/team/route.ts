import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { teamMemberCreateSchema } from "@/lib/schemas/team";
import { createTeamMember } from "@/lib/repositories/team.repo";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { revalidateSite } from "@/lib/site-content/revalidate";

export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, teamMemberCreateSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const doc = await createTeamMember(parsed.data);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.team.create",
      entityType: "TeamMember",
      entityId: String(doc._id),
      after: parsed.data,
    },
    req,
  );
  revalidateSite();
  return ok({ id: String(doc._id) });
}
