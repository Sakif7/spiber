import { Children, isValidElement, type ReactNode } from "react";
import { canEditSite, siteRowsForRequest } from "@/lib/site-content/edit-mode";
import { sectionsKey } from "@/lib/site-content/apply";
import {
  pageById,
  resolveSections,
  type SectionSetting,
} from "@/lib/site-content/pages";

/**
 * A page's top-level sections, in the order and with the visibility set in the
 * website editor. Each child carries a `key` naming its section in the page's
 * registry entry (`lib/site-content/pages`); a child the registry does not know
 * stays where it is, after the others, so nothing silently disappears.
 *
 * In the preview each section is wrapped in a layout-free element, so the editor
 * can tell which one a click landed in. Visitors get the sections bare.
 */
export async function PageSections({
  page,
  children,
}: {
  page: string;
  children: ReactNode;
}) {
  const defs = pageById(page)?.sections ?? [];
  const stored = (await siteRowsForRequest()).find(
    (r) => r.key === sectionsKey(page),
  )?.value as SectionSetting[] | undefined;
  const editing = await canEditSite();

  const byId = new Map<string, ReactNode>();
  const extras: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    // `toArray` prefixes a given key with ".$".
    const id =
      isValidElement(child) && typeof child.key === "string"
        ? child.key.replace(/^\.\$/, "")
        : null;
    if (id && defs.some((d) => d.id === id)) byId.set(id, child);
    else extras.push(child);
  }

  const sections = resolveSections(defs, stored).filter(
    (s) => s.visible && byId.has(s.id),
  );

  return (
    <>
      {sections.map((s) =>
        editing ? (
          <div
            key={s.id}
            data-site-section={`${page}/${s.id}`}
            data-site-section-label={s.label}
            data-site-edit-href={s.records?.href}
            data-site-edit-label={s.records?.label}
            style={{ display: "contents" }}
          >
            {byId.get(s.id)}
          </div>
        ) : (
          byId.get(s.id)
        ),
      )}
      {extras}
    </>
  );
}
