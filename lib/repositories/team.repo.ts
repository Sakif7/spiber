import { Types } from "mongoose";
import { connectToDatabase } from "@/lib/db/connect";
import { TeamMember, type ITeamMember } from "@/lib/models/teamMember";
import type { Lean } from "@/lib/models/_shared";
import type {
  TeamMemberCreateInput,
  TeamMemberUpdateInput,
} from "@/lib/schemas/team";
import { BUILT_IN_TEAM, DEFAULT_PHOTO_FOCUS } from "@/lib/team";

const SORT = { order: 1, createdAt: 1 } as const;

/**
 * Copy what shipped into the collection, once, the first time someone opens the
 * editor. Any row at all — even a deleted one — means this has already run, so
 * emptying the list never brings the old cards back. The unique `key` settles
 * two admins opening the page at the same moment.
 */
async function ensureBuiltInTeam() {
  if (await TeamMember.exists({})) return;
  await TeamMember.insertMany(
    BUILT_IN_TEAM.map((m, i) => ({
      key: m.key,
      name: m.name,
      role: m.role,
      bio: m.bio ?? {},
      photo: m.photo,
      focusX: (m.focus ?? DEFAULT_PHOTO_FOCUS).x,
      focusY: (m.focus ?? DEFAULT_PHOTO_FOCUS).y,
      zoom: (m.focus ?? DEFAULT_PHOTO_FOCUS).zoom,
      onHome: m.onHome,
      order: (i + 1) * 10,
    })),
    { ordered: false },
  ).catch((e: { code?: number }) => {
    if (e.code !== 11000) throw e;
  });
}

export async function listTeamForAdmin(): Promise<Lean<ITeamMember>[]> {
  await connectToDatabase();
  await ensureBuiltInTeam();
  return TeamMember.find({ deletedAt: null })
    .sort(SORT)
    .lean<Lean<ITeamMember>[]>()
    .exec();
}

/** Null until the editor has been opened: the site then shows what shipped. */
export async function listPublishedTeam(): Promise<Lean<ITeamMember>[] | null> {
  await connectToDatabase();
  if (!(await TeamMember.exists({}))) return null;
  return TeamMember.find({ deletedAt: null, published: { $ne: false } })
    .sort(SORT)
    .lean<Lean<ITeamMember>[]>()
    .exec();
}

export async function createTeamMember(input: TeamMemberCreateInput) {
  await connectToDatabase();
  await ensureBuiltInTeam();
  return TeamMember.create(input);
}

export async function updateTeamMember(
  id: string,
  patch: TeamMemberUpdateInput,
) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(id)) return null;
  return TeamMember.findOneAndUpdate({ _id: id, deletedAt: null }, patch, {
    returnDocument: "after",
  }).exec();
}

export async function softDeleteTeamMember(id: string) {
  await connectToDatabase();
  if (!Types.ObjectId.isValid(id)) return null;
  return TeamMember.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { deletedAt: new Date() },
    { returnDocument: "after" },
  ).exec();
}
