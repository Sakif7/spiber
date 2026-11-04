/**
 * The homepage's sections, in order. Company › Website › Homepage sections can
 * hide or move them; what it stores is applied over this list, so a section
 * added here later appears even on a site that has already been edited.
 */
export const HOME_SECTIONS = [
  { id: "hero", label: "Hero", locked: true },
  { id: "pillars", label: "Pillars", locked: false },
  { id: "skillDevelopment", label: "Skill development", locked: false },
  { id: "capitalEquipment", label: "Capital equipment", locked: false },
  { id: "csr", label: "CSR band", locked: false },
  { id: "stats", label: "Impact stats", locked: false },
  { id: "testimonials", label: "Testimonials", locked: false },
  { id: "management", label: "Management body", locked: false },
  { id: "news", label: "Latest news", locked: false },
  { id: "cta", label: "Call to action", locked: false },
] as const;

export type HomeSectionId = (typeof HOME_SECTIONS)[number]["id"];
export type HomeSectionSetting = { id: string; visible: boolean };

/** Stored order first (unknown ids dropped), then anything new; hero on top. */
export function resolveHomeSections(
  stored: HomeSectionSetting[] | undefined,
): { id: HomeSectionId; label: string; locked: boolean; visible: boolean }[] {
  const known = new Map<string, (typeof HOME_SECTIONS)[number]>(
    HOME_SECTIONS.map((s) => [s.id, s]),
  );
  const seen = new Set<string>();
  const rows = [];
  for (const s of stored ?? []) {
    const def = known.get(s.id);
    if (!def || seen.has(s.id) || def.locked) continue;
    seen.add(s.id);
    rows.push({ ...def, visible: s.visible !== false });
  }
  for (const def of HOME_SECTIONS) {
    if (!seen.has(def.id) && !def.locked) rows.push({ ...def, visible: true });
  }
  const hero = HOME_SECTIONS[0];
  return [{ ...hero, visible: true }, ...rows];
}
