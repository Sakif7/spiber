import { setRequestLocale } from "next-intl/server";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { loadSiteContentRows } from "@/lib/services/site-content.service";
import { COMPANY_KEY } from "@/lib/site-content/apply";
import {
  DEFAULT_COMPANY,
  type CompanyDetails,
} from "@/lib/site-content/company";
import { EditorHeader } from "@/components/admin/ui/form-shell";
import { CompanyDetailsForm } from "@/components/admin/website/company-details-form";

export const dynamic = "force-dynamic";

/** Phone numbers, emails, offices and social links shown across the website. */
export default async function WebsiteCompanyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;

  const stored = (await loadSiteContentRows()).find(
    (r) => r.key === COMPANY_KEY,
  )?.value as CompanyDetails | undefined;

  return (
    <div className="grid gap-4">
      <EditorHeader
        backHref="/admin/company/website/text"
        backLabel="Website"
        title="Company details"
        subtitle="Registration and bank details print on invoices and are not changed here."
      />
      <CompanyDetailsForm initial={stored ?? DEFAULT_COMPANY} />
    </div>
  );
}
