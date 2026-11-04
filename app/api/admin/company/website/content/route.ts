import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { siteContentSaveSchema } from "@/lib/schemas/site-content";
import {
  getContentEntry,
  getListValues,
  listContent,
  resetSiteContent,
  saveSiteContent,
} from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

/**
 * One entry by `key`, or a search over every text. These writes only touch drafts,
 * saved as someone types: the audit trail starts at Publish, which is what reaches
 * visitors, and each draft row carries who changed it.
 */
export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const params = new URL(req.url).searchParams;
  const key = params.get("key");
  if (key === null) {
    return ok(
      await listContent({
        q: params.get("q") ?? undefined,
        page: Math.max(1, Number(params.get("page")) || 1),
        pageSize: 40,
      }),
    );
  }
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
  return ok({ key: parsed.data.key });
}

/** Back to what shipped, as a draft like any other change. */
export async function DELETE(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const result = await resetSiteContent(key, admin);
  if (!result.ok) return fail({ code: result.code }, 404);
  return ok({ key });
}
