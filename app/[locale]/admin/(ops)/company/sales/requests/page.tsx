import { setRequestLocale } from "next-intl/server";
import { Inbox } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { requireSuperAdmin } from "@/lib/auth/guard";
import { listQuotations } from "@/lib/repositories/quotations.repo";
import {
  REQUEST_STATUS_LABEL,
  quotationStatusEnum,
  type QuotationStatus,
} from "@/lib/schemas/quotation";
import {
  parseListQuery,
  type ListConfig,
  type SearchParamsInput,
} from "@/lib/admin/list-params";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { ListToolbar } from "@/components/admin/ui/list-toolbar";
import { Pagination } from "@/components/admin/ui/pagination";
import { RowActions } from "@/components/admin/ui/row-actions";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { DataTable, type Column } from "@/components/admin/ui/data-table";

export const dynamic = "force-dynamic";

const LIST: ListConfig = {
  sortable: ["date", "number", "requester", "status"],
  defaultSort: "date",
  filters: ["status", "from", "to"],
};

type Row = Awaited<ReturnType<typeof listQuotations>>["items"][number];

/** What customers asked for on Medtrade, waiting to become sales orders. */
export default async function SalesRequestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsInput>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Here too, not only in the layout: Next ships a page's payload even when
  // its layout shows the refusal instead.
  if (!(await requireSuperAdmin())) return null;

  const query = parseListQuery(await searchParams, LIST);
  const parsed = quotationStatusEnum.safeParse(query.filters.status);
  const status: QuotationStatus | undefined = parsed.success
    ? parsed.data
    : undefined;
  const filtered = Boolean(query.q || status || query.filters.from);

  const { items, total, pages } = await listQuotations({
    status,
    search: query.q || undefined,
    sort: query.sort,
    dir: query.dir,
    from: query.filters.from,
    to: query.filters.to,
    page: query.page,
    pageSize: query.pageSize,
  });

  const href = (q: Row) => `/admin/company/sales/requests/${String(q._id)}`;

  const columns: Column<Row>[] = [
    {
      key: "ref",
      header: "Reference",
      sortKey: "number",
      sortDir: "asc",
      cell: (q) => (
        <Link
          href={href(q)}
          className="text-primary font-mono text-xs font-medium hover:underline"
        >
          {q.quotationNumber}
        </Link>
      ),
    },
    {
      key: "organisation",
      header: "Organisation",
      cell: (q) => q.contact.organization || "—",
    },
    {
      key: "requester",
      header: "Contact",
      sortKey: "requester",
      sortDir: "asc",
      cell: (q) => (
        <span className="text-muted-foreground">{q.contact.name}</span>
      ),
    },
    {
      key: "where",
      header: "District",
      cell: (q) => (
        <span className="text-muted-foreground">
          {q.deliveryLocation.district}
        </span>
      ),
    },
    {
      key: "items",
      header: "Items",
      align: "right",
      cell: (q) => q.items.length,
    },
    {
      key: "status",
      header: "Status",
      sortKey: "status",
      sortDir: "asc",
      cell: (q) => <StatusBadge>{REQUEST_STATUS_LABEL[q.status]}</StatusBadge>,
    },
    {
      key: "date",
      header: "Date",
      align: "right",
      sortKey: "date",
      cell: (q) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {new Date(q.createdAt).toLocaleDateString("en-GB")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right",
      mobile: "actions",
      className: "w-10",
      cell: (q) => (
        <RowActions
          label={`Actions for ${q.quotationNumber}`}
          actions={[{ label: "Open request", href: href(q), icon: "view" }]}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Requests"
        description="Proposal requests from Medtrade. Open one to choose the client and raise its sales order."
        action={
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- API CSV download, not a page route
          <a
            href="/api/admin/company/sales/requests/export"
            className="text-primary font-medium hover:underline"
          >
            Export CSV
          </a>
        }
      />

      <ListToolbar
        search={{ placeholder: "Search reference, contact, organisation…" }}
        filters={[
          {
            param: "status",
            label: "Status",
            kind: "pills",
            options: quotationStatusEnum.options.map((s) => ({
              value: s,
              label: REQUEST_STATUS_LABEL[s],
            })),
          },
        ]}
        dateRange
        sort={{
          options: [
            { value: "date", label: "Date" },
            { value: "status", label: "Status", defaultDir: "asc" },
            { value: "requester", label: "Contact", defaultDir: "asc" },
            { value: "number", label: "Reference", defaultDir: "asc" },
          ],
        }}
        currentSort={{ key: query.sort, dir: query.dir }}
        total={total}
        countLabel={`${total} request${total === 1 ? "" : "s"}`}
      />

      <DataTable
        columns={columns}
        rows={items}
        getRowKey={(q) => String(q._id)}
        sort={{ key: query.sort, dir: query.dir }}
        empty={
          filtered ? "No requests match these filters." : "No requests yet."
        }
        emptyIcon={Inbox}
        emptyDescription={
          filtered
            ? "Try clearing the search or a filter."
            : "A request arrives here when a customer asks for a proposal from their Medtrade cart."
        }
        minWidth={820}
      />

      <Pagination
        page={query.page}
        pages={pages}
        total={total}
        pageSize={query.pageSize}
        noun="requests"
      />
    </div>
  );
}
