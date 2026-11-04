import { ShieldAlert } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { AdminPageHeader } from "@/components/admin/ui/page-header";

/**
 * Editing the public website is super-admin only (owner, 2026-11-04). Shows the
 * refusal to an admin who opens a URL the sidebar never showed them. It cannot
 * keep the data out on its own: Next renders each page alongside this layout
 * and ships the page's payload even when `children` is withheld, so every page
 * checks again before it loads anything.
 */
export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireSuperAdmin();
  if (!admin) {
    return (
      <div className="space-y-6">
        <AdminPageHeader title="Website" />
        <div className="bg-card flex items-start gap-3 rounded-lg border p-4">
          <ShieldAlert className="text-destructive mt-0.5 size-5 shrink-0" />
          <p className="text-sm">
            Editing the website is restricted to <strong>super-admins</strong>.
            Use the sidebar for the pages you have access to.
          </p>
        </div>
      </div>
    );
  }
  return children;
}
