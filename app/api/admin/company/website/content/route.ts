import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { siteContentSaveSchema } from "@/lib/schemas/site-content";
import {
  getContentEntry,
  getListValues,
  resetSiteContent,
  saveSiteContent,
} from "@/lib/services/site-content.service";
import { writeAudit } from "@/lib/repositories/audit.repo";

export const dynamic = "force-dynamic";

/** One editable entry: the click-to-edit panel asks for what it just clicked. */
export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const entry = await getContentEntry(key);
  if (!entry) return fail({ code: "not_found" }, 404);
  return ok({
    entry,
    list: entry.kind === "list" ? await getListValues(key) : undefined,
  });
}

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, siteContentSaveSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const result = await saveSiteContent(parsed.data, admin);
  if (!result.ok) {
    return fail(
      { code: result.code, message: result.message },
      result.code === "not_found" ? 404 : 400,
    );
  }
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.content.save",
      entityType: "SiteContent",
      entityId: parsed.data.key,
      after: parsed.data,
    },
    req,
  );
  return ok({ key: parsed.data.key });
}

/** Back to what shipped. */
export async function DELETE(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const result = await resetSiteContent(key, admin);
  if (!result.ok) return fail({ code: result.code }, 404);
  await writeAudit(
    {
      actorId: admin.sub,
      action: "website.content.reset",
      entityType: "SiteContent",
      entityId: key,
    },
    req,
  );
  return ok({ key });
}
