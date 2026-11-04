import { setRequestLocale } from "next-intl/server";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { WebsiteEditor } from "@/components/site-editor/website-editor";

export const dynamic = "force-dynamic";

/** The website editor: the live site beside the controls for what is clicked in it. */
export default async function WebsiteEditorPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ path?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;
  const { path } = await searchParams;
  // Only a page of this site, never an address someone put in a link.
  const initialPath =
    path?.startsWith("/") && !path.startsWith("//") ? path : "/";
  return <WebsiteEditor initialPath={initialPath} />;
}
