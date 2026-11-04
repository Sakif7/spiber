import { setRequestLocale } from "next-intl/server";
import { FileText } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  parseListQuery,
  type ListConfig,
  type SearchParamsInput,
} from "@/lib/admin/list-params";
import { listContent } from "@/lib/services/site-content.service";
import { CONTENT_GROUPS } from "@/lib/site-content/catalogue";
import type { ContentEntry } from "@/lib/site-content/fields";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { DataTable, type Column } from "@/components/admin/ui/data-table";
import { FormPanelTrigger } from "@/components/admin/ui/form-panel";
import { ListToolbar } from "@/components/admin/ui/list-toolbar";
import { Pagination } from "@/components/admin/ui/pagination";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { EditLiveButton } from "@/components/admin/website/edit-live-button";
import { SiteListForm } from "@/components/admin/website/site-list-form";
import { SiteTextForm } from "@/components/admin/website/site-text-form";

export const dynamic = "force-dynamic";

const LIST: ListConfig = { filters: ["group", "status"] };

const GROUP_LABEL = new Map(CONTENT_GROUPS.map((g) => [g.id, g.label]));

const PANEL_WIDTH = "max-w-[min(38rem,94vw)]";

/** Every text on the public website: search for the words you can see. */
export default async function WebsiteTextPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsInput>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;

  const query = parseListQuery(await searchParams, LIST);
  const { items, total, pages } = await listContent({
    q: query.q,
    group: query.filters.group,
    edited: query.filters.status === "edited",
    page: query.page,
    pageSize: query.pageSize,
  });

  const columns: Column<ContentEntry>[] = [
    {
      key: "text",
      header: "Text",
      mobile: "primary",
      className: "max-w-xl whitespace-normal",
      cell: (e) =>
        e.kind === "text" ? (
          <FormPanelTrigger
            label={e.values.en || "(blank)"}
            title="Edit text"
            description={`${GROUP_LABEL.get(e.group)} › ${e.where}`}
            width={PANEL_WIDTH}
          >
            <SiteTextForm entry={e} />
          </FormPanelTrigger>
        ) : (
          <FormPanelTrigger
            label={`List with ${e.count} ${e.count === 1 ? "entry" : "entries"}`}
            title="Edit list"
            description={`${GROUP_LABEL.get(e.group)} › ${e.where}`}
          >
            <SiteListForm listKey={e.key} />
          </FormPanelTrigger>
        ),
    },
    {
      key: "where",
      header: "Where",
      className: "max-w-xs whitespace-normal text-muted-foreground",
      cell: (e) => `${GROUP_LABEL.get(e.group)} › ${e.where}`,
    },
    {
      key: "status",
      header: "Status",
      cell: (e) =>
        e.edited ? (
          <StatusBadge tone="info">Edited</StatusBadge>
        ) : (
          <span className="text-muted-foreground">Original</span>
        ),
    },
  ];

  const filtered = Boolean(query.q || query.filters.group);

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Text"
        description="Every word on the public website, in English, Bangla and Japanese. Changes go live as soon as they are saved."
        action={<EditLiveButton />}
      />
      <ListToolbar
        search={{ placeholder: "Type the words you can see on the page…" }}
        filters={[
          {
            param: "group",
            label: "Page",
            kind: "select",
            options: CONTENT_GROUPS.map((g) => ({
              value: g.id,
              label: g.label,
            })),
          },
          {
            param: "status",
            label: "Status",
            kind: "pills",
            options: [{ value: "edited", label: "Edited" }],
          },
        ]}
        total={total}
        countLabel={`${total} ${total === 1 ? "text" : "texts"}`}
      />
      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(e) => e.key}
        empty={filtered ? "No text matches that." : "Nothing edited yet."}
        emptyIcon={FileText}
        emptyDescription={
          filtered
            ? "Try fewer words, or another page."
            : "Search for any text on the site to change it."
        }
        minWidth={760}
      />
      <Pagination
        page={query.page}
        pages={pages}
        total={total}
        pageSize={query.pageSize}
        noun="texts"
      />
    </div>
  );
}
