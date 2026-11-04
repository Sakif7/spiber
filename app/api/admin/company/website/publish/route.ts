import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { publishDrafts } from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

/** Send every unpublished change live. */
export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const result = await publishDrafts(admin);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.publish",
      entityType: "SiteContent",
      entityId: "drafts",
      after: result,
    },
    req,
  );
  return ok(result);
}
