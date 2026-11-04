import { listPublishedTeam } from "@/lib/repositories/team.repo";
import { localize, type Localized } from "@/lib/schemas/localized";
import { logger } from "@/lib/log";
import {
  BUILT_IN_TEAM,
  DEFAULT_PHOTO_FOCUS,
  type TeamMemberView,
} from "@/lib/team";
import type { Locale } from "@/i18n/routing";

/** An optional localized field: blank stays blank rather than failing `localize`. */
function localizeOptional(
  value: { en?: string; bn?: string; ja?: string } | null | undefined,
  locale: Locale,
): string {
  if (!value) return "";
  return localize({ ...value, en: value.en ?? "" } as Localized, locale);
}

function builtInTeam(locale: Locale): TeamMemberView[] {
  return BUILT_IN_TEAM.map((m) => ({
    id: m.key,
    name: m.name,
    role: localize(m.role, locale),
    bio: localizeOptional(m.bio, locale),
    photo: m.photo,
    focus: m.focus ?? DEFAULT_PHOTO_FOCUS,
    linkedinUrl: "",
    email: "",
    onHome: m.onHome,
  }));
}

/**
 * The managing body in the visitor's language. Like the other landing reads it
 * degrades gracefully: with the database unavailable the page still renders,
 * showing the built-in list.
 */
export async function getPublicTeam(locale: Locale): Promise<TeamMemberView[]> {
  try {
    const rows = await listPublishedTeam();
    if (!rows) return builtInTeam(locale);
    return rows.map((r) => ({
      id: String(r._id),
      name: r.name,
      role: localize(r.role, locale),
      bio: localizeOptional(r.bio, locale),
      photo: r.photo ?? "",
      focus: {
        x: r.focusX ?? DEFAULT_PHOTO_FOCUS.x,
        y: r.focusY ?? DEFAULT_PHOTO_FOCUS.y,
        zoom: r.zoom ?? DEFAULT_PHOTO_FOCUS.zoom,
      },
      linkedinUrl: r.linkedinUrl ?? "",
      email: r.email ?? "",
      onHome: r.onHome === true,
    }));
  } catch (err) {
    logger.warn("team: read failed; showing the built-in list", err);
    return builtInTeam(locale);
  }
}
