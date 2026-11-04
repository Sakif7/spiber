import { setRequestLocale } from "next-intl/server";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { loadSiteContentRows } from "@/lib/services/site-content.service";
import { HOME_SECTIONS_KEY } from "@/lib/site-content/apply";
import {
  resolveHomeSections,
  type HomeSectionSetting,
} from "@/lib/site-content/home-sections";
import { EditorHeader } from "@/components/admin/ui/form-shell";
import { HomeSectionsForm } from "@/components/admin/website/home-sections-form";

export const dynamic = "force-dynamic";

/** Which sections the home page shows, and in what order. */
export default async function WebsiteHomeSectionsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;

  const stored = (await loadSiteContentRows()).find(
    (r) => r.key === HOME_SECTIONS_KEY,
  )?.value as HomeSectionSetting[] | undefined;

  return (
    <div className="grid gap-4">
      <EditorHeader
        backHref="/admin/company/website/text"
        backLabel="Website"
        title="Homepage sections"
        subtitle="Turn a section off to hide it. Its text and photos are kept."
      />
      <HomeSectionsForm initial={resolveHomeSections(stored)} />
    </div>
  );
}
