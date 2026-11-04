import { ok, fail } from "@/lib/http/respond";
import { parseJson } from "@/lib/http/validate";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { teamListSchema } from "@/lib/schemas/team";
import { saveTeam } from "@/lib/services/site-content.service";
import { getEditorTeam } from "@/lib/services/team.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  return ok({ people: await getEditorTeam() });
}

export async function PUT(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return fail({ code: "forbidden" }, 403);
  const parsed = await parseJson(req, teamListSchema);
  if (!parsed.success)
    return fail({ code: "invalid_input", details: parsed.issues }, 400);
  await saveTeam(parsed.data.people, admin);
  return ok({ saved: true });
}
