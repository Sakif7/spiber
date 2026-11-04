import mongoose, { Schema, type Model } from "mongoose";
import {
  localizedDef,
  localizedOptionalDef,
  type LocalizedDoc,
} from "./_shared";

/**
 * A card on the managing body (`/company/team`, and the homepage for those with
 * `onHome`). The collection starts empty: `lib/team.ts` holds what shipped, and
 * Company › Website › Managing body copies it in the first time it opens.
 */
export interface ITeamMember {
  /** Set on the rows copied from `lib/team.ts`, so they are only copied once. */
  key?: string | null;
  name: string;
  role: LocalizedDoc;
  bio?: Partial<LocalizedDoc> | null;
  photo: string;
  /** Where the crop centres in the photo (%), and how far it is zoomed in. */
  focusX: number;
  focusY: number;
  zoom: number;
  onHome: boolean;
  linkedinUrl?: string | null;
  email?: string | null;
  order: number;
  published: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamMemberSchema = new Schema<ITeamMember>(
  {
    key: { type: String, default: null },
    name: { type: String, required: true, trim: true },
    role: { ...localizedDef },
    bio: { ...localizedOptionalDef },
    photo: { type: String, default: "" },
    focusX: { type: Number, default: 50 },
    focusY: { type: Number, default: 0 },
    zoom: { type: Number, default: 1 },
    onHome: { type: Boolean, default: false },
    linkedinUrl: { type: String, default: null },
    email: { type: String, lowercase: true, trim: true, default: null },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
  },
  { collection: "team_members", timestamps: true },
);

teamMemberSchema.index({ deletedAt: 1, order: 1, createdAt: 1 });
teamMemberSchema.index(
  { key: 1 },
  { unique: true, partialFilterExpression: { key: { $type: "string" } } },
);

export const TeamMember: Model<ITeamMember> =
  (mongoose.models.TeamMember as Model<ITeamMember>) ??
  mongoose.model<ITeamMember>("TeamMember", teamMemberSchema);
