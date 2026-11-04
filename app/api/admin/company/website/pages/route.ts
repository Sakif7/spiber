import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { listEditorPages } from "@/lib/services/site-pages.service";

export const dynamic = "force-dynamic";

/** Every public page, with a real address for those that need a record. */
export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  return ok({ pages: await listEditorPages() });
}
