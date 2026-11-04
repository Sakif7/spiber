import { connectToDatabase } from "@/lib/db/connect";
import { SiteContent, SiteContentDraft } from "@/lib/models/siteContent";
import { listLegacyTeam } from "@/lib/repositories/team.repo";
import { localize, type Localized } from "@/lib/schemas/localized";
import type { TeamPerson } from "@/lib/schemas/team";
import { logger } from "@/lib/log";
import { TEAM_KEY } from "@/lib/site-content/apply";
import { siteRowsForRequest } from "@/lib/site-content/edit-mode";
import {
  BUILT_IN_TEAM,
  DEFAULT_PHOTO_FOCUS,
  type TeamMemberView,
} from "@/lib/team";
import type { Locale } from "@/i18n/routing";

function builtInPeople(): TeamPerson[] {
  return BUILT_IN_TEAM.map((m) => {
    const focus = m.focus ?? DEFAULT_PHOTO_FOCUS;
    return {
      id: m.key,
      name: m.name,
      role: { en: m.role.en, bn: m.role.bn ?? "", ja: m.role.ja ?? "" },
      bio: {
        en: m.bio?.en ?? "",
        bn: m.bio?.bn ?? "",
        ja: m.bio?.ja ?? "",
      },
      photo: m.photo,
      focusX: focus.x,
      focusY: focus.y,
      zoom: focus.zoom,
      onHome: m.onHome,
      visible: true,
      linkedinUrl: "",
      email: "",
    };
  });
}

/** What was typed into the earlier admin page, or what shipped. */
async function peopleBeforeEditor(): Promise<TeamPerson[]> {
  const legacy = await listLegacyTeam();
  if (legacy.length === 0) return builtInPeople();
  return legacy.map((r) => ({
    id: r.key ?? String(r._id),
    name: r.name,
    role: { en: r.role.en, bn: r.role.bn ?? "", ja: r.role.ja ?? "" },
    bio: {
      en: r.bio?.en ?? "",
      bn: r.bio?.bn ?? "",
      ja: r.bio?.ja ?? "",
    },
    photo: r.photo ?? "",
    focusX: r.focusX ?? DEFAULT_PHOTO_FOCUS.x,
    focusY: r.focusY ?? DEFAULT_PHOTO_FOCUS.y,
    zoom: r.zoom ?? DEFAULT_PHOTO_FOCUS.zoom,
    onHome: r.onHome === true,
    visible: r.published !== false,
    linkedinUrl: r.linkedinUrl ?? "",
    email: r.email ?? "",
  }));
}

/** The list the editor works on: its draft, else what is published, else earlier. */
export async function getEditorTeam(): Promise<TeamPerson[]> {
  await connectToDatabase();
  const draft = await SiteContentDraft.findOne({ key: TEAM_KEY }).lean().exec();
  if (draft?.value) return draft.value as TeamPerson[];
  const row = await SiteContent.findOne({ key: TEAM_KEY }).lean().exec();
  if (row && !draft) return row.value as TeamPerson[];
  return peopleBeforeEditor();
}

function toView(p: TeamPerson, locale: Locale): TeamMemberView {
  return {
    id: p.id,
    name: p.name,
    role: localize(p.role as Localized, locale),
    bio: p.bio.en ? localize(p.bio as Localized, locale) : "",
    photo: p.photo,
    focus: { x: p.focusX, y: p.focusY, zoom: p.zoom },
    linkedinUrl: p.linkedinUrl,
    email: p.email,
    onHome: p.onHome,
  };
}

/**
 * The managing body in the visitor's language. Like the other landing reads it
 * degrades gracefully: with the database unavailable the page still renders,
 * showing the built-in list.
 */
export async function getPublicTeam(locale: Locale): Promise<TeamMemberView[]> {
  try {
    const stored = (await siteRowsForRequest()).find((r) => r.key === TEAM_KEY)
      ?.value as TeamPerson[] | undefined;
    const people = stored ?? (await peopleBeforeEditor());
    return people.filter((p) => p.visible).map((p) => toView(p, locale));
  } catch (err) {
    logger.warn("team: read failed; showing the built-in list", err);
    return builtInPeople().map((p) => toView(p, locale));
  }
}
