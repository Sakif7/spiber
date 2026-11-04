import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { restoreRevision } from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

/** Undo one change: the key goes back to what it read before it. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const { id } = await params;
  const result = await restoreRevision(id, admin);
  if (!result.ok) return fail({ code: result.code }, 404);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.content.restore",
      entityType: "SiteContentRevision",
      entityId: id,
    },
    req,
  );
  return ok({ id });
}
