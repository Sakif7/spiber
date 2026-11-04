import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { draftMode } from "next/headers";
import { routing } from "./routing";
import { siteMessages } from "@/lib/site-content/overlay";

/** Edit mode is a browser's draft-mode cookie, only ever set for a super admin. */
async function isEditing(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}

/**
 * Per-request i18n config consumed by the next-intl plugin. Resolves the
 * active locale (falling back to the default for unknown values) and loads its
 * UI message catalog from `messages/<locale>.json`, with whatever has been
 * edited in Company › Website laid over it.
 */
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const base = (await import(`../messages/${locale}.json`)).default;
  return {
    locale,
    messages: await siteMessages(locale, base, await isEditing()),
  };
});
