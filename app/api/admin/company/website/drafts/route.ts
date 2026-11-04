import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  discardDrafts,
  listDrafts,
  listOrphans,
} from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

export const dynamic = "force-dynamic";

/** What Publish would send live. */
export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const [drafts, orphans] = await Promise.all([listDrafts(), listOrphans()]);
  return ok({ drafts, orphans });
}

/** Forget unpublished changes: one with `?key=`, otherwise all of them. */
export async function DELETE(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const key = new URL(req.url).searchParams.get("key") ?? undefined;
  const result = await discardDrafts(key);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.drafts.discard",
      entityType: "SiteContentDraft",
      entityId: key ?? "all",
      after: result,
    },
    req,
  );
  return ok(result);
}
