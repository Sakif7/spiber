/**
 * The public website as the editor sees it: every page, what it is made of, and
 * where the rows on it are edited. Client-safe: no DB import.
 */

export type EmptyItem = string | { [field: string]: EmptyItem | EmptyItem[] };

/**
 * A list a person may add to and remove from. `*` stands for one path segment.
 * `item` is what a new entry starts as; a list that already has entries could
 * infer it, an empty one cannot.
 */
export type ResizableList = { path: string; item: EmptyItem };

/** Where the rows drawn on a page or section are edited. */
export type RecordsLink = { label: string; href: string };

export type SectionDef = {
  id: string;
  label: string;
  /** Cannot be hidden or moved: the page reads wrong without it, in this spot. */
  locked?: boolean;
  /** Its content comes from records, so a click on it says where. */
  records?: RecordsLink;
};

/** What fills `:param` in a path, looked up on the server. */
export type SampleKind =
  | "kartProduct"
  | "kartCategory"
  | "kartSeller"
  | "kartOrder"
  | "medtradeProduct"
  | "medtradeCategory"
  | "medtradeOrder"
  | "softwareProduct"
  | "softwarePurchase"
  | "course"
  | "lesson"
  | "enrollment"
  | "certificate"
  | "blogPost"
  | "blogCategory"
  | "blogTag"
  | "career"
  | "event"
  | "gallery"
  | "doctor"
  | "hospital"
  | "destination"
  | "tourismPackage"
  | "accountOrder"
  | "accountQuotation"
  | "accountCase"
  | "invoice"
  | "payLink"
  | "proposal";

export type SitePage = {
  /** Stable: a stored section order is keyed by it. */
  id: string;
  label: string;
  /** The heading it sits under in the page picker. */
  group: string;
  /** With `:name` for a part that comes from a record. */
  path: string;
  sample?: SampleKind;
  /** Where the rows on this page are edited, when they are not text. */
  records?: RecordsLink;
  /** Only something to see when signed in. */
  signedIn?: boolean;
  /** Top-level sections, in the order the page declares them. */
  sections?: SectionDef[];
};

/** A stored section: order and whether it shows. */
export type SectionSetting = { id: string; visible: boolean };

export type ResolvedSection = SectionDef & { visible: boolean };

/**
 * Stored order first (unknown ids dropped), then anything added in code since, in
 * its place. A locked section keeps its own position and always shows.
 */
export function resolveSections(
  defs: SectionDef[],
  stored: SectionSetting[] | undefined,
): ResolvedSection[] {
  const known = new Map(defs.map((d) => [d.id, d]));
  const seen = new Set<string>();
  const movable: ResolvedSection[] = [];
  for (const s of stored ?? []) {
    const def = known.get(s.id);
    if (!def || def.locked || seen.has(s.id)) continue;
    seen.add(s.id);
    movable.push({ ...def, visible: s.visible !== false });
  }
  for (const def of defs) {
    if (!def.locked && !seen.has(def.id)) {
      movable.push({ ...def, visible: true });
    }
  }
  // Locked ones go back where the page declares them.
  const out: ResolvedSection[] = [];
  let next = 0;
  for (const def of defs) {
    if (def.locked) out.push({ ...def, visible: true });
    else out.push(movable[next++]);
  }
  return out;
}

/** Does this real path belong to that pattern? */
export function pathMatches(pattern: string, path: string): boolean {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("/").filter(Boolean);
  return (
    a.length === b.length &&
    a.every((seg, i) => seg.startsWith(":") || seg === b[i])
  );
}
