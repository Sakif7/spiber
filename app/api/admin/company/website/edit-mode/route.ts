import { draftMode } from "next/headers";
import { z } from "zod";
import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";

/**
 * Click-to-edit on the live pages, for this browser only. Next's draft-mode
 * cookie is signed per build, so nobody can turn it on by hand, and the overlay
 * still checks the role before it mounts.
 */
const schema = z.object({ on: z.boolean() });

export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, schema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);

  const draft = await draftMode();
  if (parsed.data.on) draft.enable();
  else draft.disable();
  return ok({ on: parsed.data.on });
}
