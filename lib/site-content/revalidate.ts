import { revalidatePath } from "next/cache";
import { logger } from "@/lib/log";

/**
 * Throw away every cached public page, so an edit in Company › Website shows on
 * the next visit. Outside a request (tests, scripts) Next refuses; the edit is
 * saved either way, and the page's own `revalidate` catches up.
 */
export function revalidateSite() {
  try {
    revalidatePath("/", "layout");
  } catch (e) {
    logger.warn("site: could not revalidate the public pages", e);
  }
}
