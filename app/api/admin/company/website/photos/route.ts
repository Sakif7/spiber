import { ok, fail } from "@/lib/http/respond";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { getPhoto, listPhotos } from "@/lib/services/site-content.service";

export const dynamic = "force-dynamic";

/** Every named photo, or one by `?slot=`. */
export async function GET(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const slot = new URL(req.url).searchParams.get("slot");
  if (slot === null) return ok({ photos: await listPhotos() });
  const photo = await getPhoto(slot);
  if (!photo) return fail({ code: "not_found" }, 404);
  return ok(photo);
}
