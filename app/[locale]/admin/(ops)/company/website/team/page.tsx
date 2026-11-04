import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { UsersRound } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { listTeamForAdmin } from "@/lib/repositories/team.repo";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { DataTable, type Column } from "@/components/admin/ui/data-table";
import {
  FormPanelButton,
  FormPanelTrigger,
} from "@/components/admin/ui/form-panel";
import { RowActions } from "@/components/admin/ui/row-actions";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import {
  TeamMemberForm,
  type TeamMemberInitial,
} from "@/components/admin/website/team-member-form";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  /** These records are small, so the list carries what the edit panel needs. */
  initial: TeamMemberInitial;
  name: string;
  role: string;
  photo: string;
  onHome: boolean;
  order: number;
  published: boolean;
};

/** Who appears on the Managing Body page, and which of them on the landing page. */
export default async function WebsiteTeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;

  const rows: Row[] = (await listTeamForAdmin()).map((d) => ({
    id: String(d._id),
    initial: {
      name: d.name,
      role: d.role,
      bio: d.bio ?? {},
      photo: d.photo ?? "",
      focusX: d.focusX,
      focusY: d.focusY,
      zoom: d.zoom,
      onHome: d.onHome === true,
      linkedinUrl: d.linkedinUrl ?? "",
      email: d.email ?? "",
      order: d.order ?? 0,
      published: d.published !== false,
    },
    name: d.name,
    role: d.role.en,
    photo: d.photo ?? "",
    onHome: d.onHome === true,
    order: d.order ?? 0,
    published: d.published !== false,
  }));

  const columns: Column<Row>[] = [
    {
      key: "photo",
      header: "",
      className: "w-12",
      mobile: "hidden",
      cell: (r) =>
        r.photo ? (
          <span className="border-border relative block size-9 overflow-hidden rounded-full border">
            <Image
              src={r.photo}
              alt=""
              fill
              sizes="36px"
              style={{ objectFit: "cover", objectPosition: "center top" }}
            />
          </span>
        ) : (
          <span className="bg-muted block size-9 rounded-full" />
        ),
    },
    {
      key: "name",
      header: "Name",
      cell: (r) => (
        <FormPanelTrigger
          label={r.name}
          title="Edit person"
          description={r.role}
        >
          <TeamMemberForm id={r.id} initial={r.initial} />
        </FormPanelTrigger>
      ),
    },
    { key: "role", header: "Title", cell: (r) => r.role },
    {
      key: "home",
      header: "Landing page",
      cell: (r) =>
        r.onHome ? (
          <span className="text-[var(--tone-success-fg)]">✓</span>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: "order",
      header: "Order",
      align: "right",
      className: "font-mono text-muted-foreground",
      cell: (r) => r.order,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <StatusBadge>{r.published ? "Published" : "Hidden"}</StatusBadge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      mobile: "actions",
      className: "w-10",
      cell: (r) => (
        <RowActions
          label={`Actions for ${r.name}`}
          actions={[
            {
              label: "Edit",
              icon: "edit",
              panel: {
                title: "Edit person",
                description: r.role,
                content: <TeamMemberForm id={r.id} initial={r.initial} />,
              },
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Managing body"
        description="Everyone here shows on the Managing Body page. Turn on Landing page for those who also show on the home page."
        action={
          <FormPanelButton
            label="Add person"
            title="Add person"
            description="A new card on the Managing Body page."
          >
            <TeamMemberForm />
          </FormPanelButton>
        }
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty="No one on the managing body."
        emptyIcon={UsersRound}
        emptyDescription="The section is hidden from the website until someone is added."
        minWidth={760}
      />
    </div>
  );
}
