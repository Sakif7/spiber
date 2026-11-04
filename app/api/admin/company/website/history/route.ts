import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { listPublishes } from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const page = Number(new URL(req.url).searchParams.get("page")) || 1;
  return ok(await listPublishes(Math.max(1, page), 15));
}
