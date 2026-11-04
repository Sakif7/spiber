import { cache } from "react";
import { draftMode } from "next/headers";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { siteRows } from "./overlay";

/**
 * Is this request the website editor's preview? Its draft-mode cookie says it
 * asked to, and the role is checked again: the cookie outlives a sign-out or a
 * demotion, and it now reveals unpublished work. A visitor has no cookie, so this
 * costs them nothing.
 */
export const canEditSite = cache(async (): Promise<boolean> => {
  try {
    if (!(await draftMode()).isEnabled) return false;
  } catch {
    // Outside a request: a build, or a script.
    return false;
  }
  return Boolean(await requireSuperAdmin());
});

/** The rows behind this render, drafts included in the preview. */
export const siteRowsForRequest = cache(async () =>
  siteRows(await canEditSite()),
);
