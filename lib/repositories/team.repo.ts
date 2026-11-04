import { connectToDatabase } from "@/lib/db/connect";
import { TeamMember, type ITeamMember } from "@/lib/models/teamMember";
import type { Lean } from "@/lib/models/_shared";

/**
 * The managing body as it was kept before it became part of the website editor's
 * content (`data:team`). Read only until the first publish replaces it, so nothing
 * typed into the earlier admin page is lost.
 */
export async function listLegacyTeam(): Promise<Lean<ITeamMember>[]> {
  await connectToDatabase();
  return TeamMember.find({ deletedAt: null })
    .sort({ order: 1, createdAt: 1 })
    .lean<Lean<ITeamMember>[]>()
    .exec();
}
