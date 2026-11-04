import { draftMode } from "next/headers";
import { requireSuperAdmin } from "@/lib/auth/guard";

/**
 * Is this browser editing the live site? Its draft-mode cookie says it asked to,
 * and the role is checked again, because the cookie outlives a demotion.
 */
export async function canEditSite(): Promise<boolean> {
  return (await draftMode()).isEnabled && Boolean(await requireSuperAdmin());
}
