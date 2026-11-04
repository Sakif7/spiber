import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth/guard";

/** Text, Photos, Managing body and the rest became the one editor. */
export default async function OldWebsitePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!(await requireSuperAdmin())) return null;
  redirect(`/${locale}/admin/company/website`);
}
