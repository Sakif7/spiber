import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { getComponent } from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

/** Everything that edits together with a selected text. */
export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const key = new URL(req.url).searchParams.get("key") ?? "";
  const component = await getComponent(key);
  if (!component) return fail({ code: "not_found" }, 404);
  return ok(component);
}
