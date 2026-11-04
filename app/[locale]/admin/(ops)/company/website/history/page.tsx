import { setRequestLocale } from "next-intl/server";
import { History } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  parseListQuery,
  type ListConfig,
  type SearchParamsInput,
} from "@/lib/admin/list-params";
import { listRevisions } from "@/lib/services/site-content.service";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { DataTable, type Column } from "@/components/admin/ui/data-table";
import { Pagination } from "@/components/admin/ui/pagination";
import { UndoChangeButton } from "@/components/admin/website/undo-change-button";

export const dynamic = "force-dynamic";

const LIST: ListConfig = {};

type Row = {
  id: string;
  where: string;
  summary: string;
  who: string;
  at: string;
};

/** A short reading of what a change put there. */
function summarize(kind: string, after: unknown): string {
  if (after === null || after === undefined) return "Back to the original";
  if (kind === "text") {
    const en = (after as { en?: string }).en;
    return en ? en.slice(0, 120) : "A translation";
  }
  if (kind === "list") {
    const count = (after as { en?: unknown[] }).en?.length ?? 0;
    return `List with ${count} ${count === 1 ? "entry" : "entries"}`;
  }
  if (kind === "image") return "New photo";
  return "Updated";
}

/** Everything anyone has changed on the website, newest first. */
export default async function WebsiteHistoryPage({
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
  const { items, total, pages } = await listRevisions(
    query.page,
    query.pageSize,
  );
  const rows: Row[] = items.map((r) => ({
    id: String(r._id),
    where: r.where || r.key,
    summary: summarize(r.kind, r.after),
    who: r.actorEmail ?? "",
    at: new Date(r.createdAt).toISOString(),
  }));

  const columns: Column<Row>[] = [
    {
      key: "at",
      header: "When",
      className: "text-muted-foreground whitespace-nowrap",
      cell: (r) =>
        new Date(r.at).toLocaleString("en-GB", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Dhaka",
        }),
    },
    {
      key: "where",
      header: "Where",
      mobile: "primary",
      className: "max-w-xs whitespace-normal",
      cell: (r) => r.where,
    },
    {
      key: "summary",
      header: "Changed to",
      className: "max-w-md whitespace-normal text-muted-foreground",
      cell: (r) => r.summary,
    },
    {
      key: "who",
      header: "Who",
      className: "text-muted-foreground",
      cell: (r) => r.who,
    },
    {
      key: "undo",
      header: "",
      align: "right",
      mobile: "actions",
      cell: (r) => <UndoChangeButton id={r.id} />,
    },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Change history"
        description="Undo puts that item back to what it read before the change. The undo is listed here too, so it can be undone."
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        empty="Nothing has been changed yet."
        emptyIcon={History}
        emptyDescription="Edits to the website's text, photos and details will be listed here."
        minWidth={760}
      />
      <Pagination
        page={query.page}
        pages={pages}
        total={total}
        pageSize={query.pageSize}
        noun="changes"
      />
    </div>
  );
}
