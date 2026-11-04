import mongoose, { Schema, type Model, type Types } from "mongoose";

/**
 * One edit to the public website, laid over the code's defaults at read time
 * (`lib/site-content/overlay.ts`). No row means the site shows what shipped, so
 * deleting a row is how an edit goes back to the original.
 *
 *  text   a catalogue string: `{ en?, bn?, ja? }`, an absent locale keeps its own
 *  list   a whole list (entries added or removed): `{ en: [], bn: [], ja: [] }`
 *  image  a photo slot: `{ src }`, keyed `image:<slot>`
 *  data   company details or homepage sections, keyed `data:<name>`
 */
export type SiteContentKind = "text" | "list" | "image" | "data";

export interface ISiteContent {
  key: string;
  kind: SiteContentKind;
  value: unknown;
  updatedBy?: Types.ObjectId | string | null;
  createdAt: Date;
  updatedAt: Date;
}

const siteContentSchema = new Schema<ISiteContent>(
  {
    key: { type: String, required: true, unique: true },
    kind: { type: String, required: true },
    value: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { collection: "site_content", timestamps: true, minimize: false },
);

export const SiteContent: Model<ISiteContent> =
  (mongoose.models.SiteContent as Model<ISiteContent>) ??
  mongoose.model<ISiteContent>("SiteContent", siteContentSchema);

/**
 * A change made in the website editor that visitors do not see yet. Laid over the
 * published rows for the editor's preview only; Publish moves each one to
 * `site_content`. `value` null means "back to the original".
 */
export interface ISiteContentDraft {
  key: string;
  kind: SiteContentKind;
  /** Where it is on the site, in words. */
  where: string;
  value: unknown;
  updatedBy?: Types.ObjectId | string | null;
  actorEmail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const siteContentDraftSchema = new Schema<ISiteContentDraft>(
  {
    key: { type: String, required: true, unique: true },
    kind: { type: String, required: true },
    where: { type: String, default: "" },
    value: { type: Schema.Types.Mixed, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorEmail: { type: String, default: null },
  },
  { collection: "site_content_drafts", timestamps: true, minimize: false },
);

export const SiteContentDraft: Model<ISiteContentDraft> =
  (mongoose.models.SiteContentDraft as Model<ISiteContentDraft>) ??
  mongoose.model<ISiteContentDraft>("SiteContentDraft", siteContentDraftSchema);

/**
 * Every change, kept so any of them can be undone. Append-only: restoring an
 * older value is itself a new change. `before` null means the key was showing
 * the original; `after` null means it went back to it. Changes published together
 * share a `publishId`; rows from before drafts have none.
 */
export interface ISiteContentRevision {
  key: string;
  kind: SiteContentKind;
  /** Where it is on the site, in words, as it read then. */
  where: string;
  before: unknown;
  after: unknown;
  publishId?: string | null;
  actorId?: Types.ObjectId | string | null;
  actorEmail?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const siteContentRevisionSchema = new Schema<ISiteContentRevision>(
  {
    key: { type: String, required: true },
    kind: { type: String, required: true },
    where: { type: String, default: "" },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    publishId: { type: String, default: null },
    actorId: { type: Schema.Types.ObjectId, ref: "User", default: null },
    actorEmail: { type: String, default: null },
  },
  { collection: "site_content_revisions", timestamps: true, minimize: false },
);

siteContentRevisionSchema.index({ createdAt: -1 });
siteContentRevisionSchema.index({ key: 1, createdAt: -1 });
siteContentRevisionSchema.index({ publishId: 1 });

export const SiteContentRevision: Model<ISiteContentRevision> =
  (mongoose.models.SiteContentRevision as Model<ISiteContentRevision>) ??
  mongoose.model<ISiteContentRevision>(
    "SiteContentRevision",
    siteContentRevisionSchema,
  );
