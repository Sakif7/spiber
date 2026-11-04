import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { undoPublish } from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

/** Undo a publish: what it changed goes back, live, at once. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const { id } = await params;
  const result = await undoPublish(id, admin);
  if (!result.ok) return fail({ code: result.code }, 404);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.publish.undo",
      entityType: "SiteContentRevision",
      entityId: id,
    },
    req,
  );
  return ok({ id });
}
