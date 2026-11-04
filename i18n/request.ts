import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";
import { canEditSite } from "@/lib/site-content/edit-mode";
import { siteMessages } from "@/lib/site-content/overlay";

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
    messages: await siteMessages(locale, base, await canEditSite()),
  };
});
