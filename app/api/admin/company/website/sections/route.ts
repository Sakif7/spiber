import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { siteSectionsSchema } from "@/lib/schemas/site-content";
import { getSections, saveSections } from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

/** A page's sections, in the order and state its preview shows. */
export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const page = new URL(req.url).searchParams.get("page") ?? "";
  return ok({ sections: (await getSections(page)) ?? [] });
}

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, siteSectionsSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);
  const result = await saveSections(
    parsed.data.page,
    parsed.data.sections,
    admin,
  );
  if (!result.ok) return fail({ code: result.code }, 404);
  return ok({ saved: true });
}
