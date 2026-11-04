import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { teamMemberUpdateSchema } from "@/lib/schemas/team";
import {
  softDeleteTeamMember,
  updateTeamMember,
} from "@/lib/repositories/team.repo";
import { writeAudit } from "@/lib/repositories/audit.repo";
import { revalidateSite } from "@/lib/site-content/revalidate";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const { id } = await params;
  const parsed = await parseJson(req, teamMemberUpdateSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const doc = await updateTeamMember(id, parsed.data);
  if (!doc) return fail({ code: "not_found" }, 404);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.team.update",
      entityType: "TeamMember",
      entityId: id,
      after: parsed.data,
    },
    req,
  );
  revalidateSite();
  return ok({ id });
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const { id } = await params;

  const doc = await softDeleteTeamMember(id);
  if (!doc) return fail({ code: "not_found" }, 404);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.team.delete",
      entityType: "TeamMember",
      entityId: id,
    },
    req,
  );
  revalidateSite();
  return ok({ id });
}
