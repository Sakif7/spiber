import Image from "next/image";
import { setRequestLocale } from "next-intl/server";
import { Image as ImageIcon } from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  parseListQuery,
  type ListConfig,
  type SearchParamsInput,
} from "@/lib/admin/list-params";
import { loadSiteContentRows } from "@/lib/services/site-content.service";
import { IMAGE_KEY_PREFIX } from "@/lib/site-content/apply";
import { SITE_IMAGES } from "@/lib/site-content/images";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { DataTable, type Column } from "@/components/admin/ui/data-table";
import { FormPanelTrigger } from "@/components/admin/ui/form-panel";
import { ListToolbar } from "@/components/admin/ui/list-toolbar";
import { Pagination } from "@/components/admin/ui/pagination";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { SiteImageForm } from "@/components/admin/website/site-image-form";

export const dynamic = "force-dynamic";

const LIST: ListConfig = { filters: ["group", "status"] };

type Row = {
  slot: string;
  group: string;
  label: string;
  src: string;
  original: string;
  edited: boolean;
};

/** The photos the pages draw from the code. A record's own photo is on the record. */
export default async function WebsitePhotosPage({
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
  const stored = new Map(
    (await loadSiteContentRows())
      .filter((r) => r.key.startsWith(IMAGE_KEY_PREFIX))
      .map((r) => [
        r.key.slice(IMAGE_KEY_PREFIX.length),
        (r.value as { src: string }).src,
      ]),
  );
  const all: Row[] = Object.entries(SITE_IMAGES).map(([slot, def]) => ({
    slot,
    group: def.group,
    label: def.label,
    src: stored.get(slot) ?? def.src,
    original: def.src,
    edited: stored.has(slot),
  }));
  const groups = [...new Set(all.map((r) => r.group))];

  const needle = query.q.toLowerCase();
  const matching = all.filter(
    (r) =>
      (!query.filters.group || r.group === query.filters.group) &&
      (query.filters.status !== "edited" || r.edited) &&
      (!needle || `${r.group} ${r.label}`.toLowerCase().includes(needle)),
  );
  const pages = Math.max(1, Math.ceil(matching.length / query.pageSize));
  const rows = matching.slice(
    (query.page - 1) * query.pageSize,
    query.page * query.pageSize,
  );

  const columns: Column<Row>[] = [
    {
      key: "photo",
      header: "",
      className: "w-24",
      mobile: "hidden",
      cell: (r) => (
        <span className="border-border relative block h-12 w-20 overflow-hidden rounded border">
          <Image
            src={r.src}
            alt=""
            fill
            sizes="80px"
            style={{ objectFit: "cover" }}
          />
        </span>
      ),
    },
    {
      key: "label",
      header: "Where it shows",
      mobile: "primary",
      cell: (r) => (
        <FormPanelTrigger
          label={r.label}
          title="Replace photo"
          description={`${r.group} › ${r.label}`}
        >
          <SiteImageForm slot={r.slot} current={r.src} original={r.original} />
        </FormPanelTrigger>
      ),
    },
    {
      key: "group",
      header: "Page",
      className: "text-muted-foreground",
      cell: (r) => r.group,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) =>
        r.edited ? (
          <StatusBadge tone="info">Replaced</StatusBadge>
        ) : (
          <span className="text-muted-foreground">Original</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Photos"
        description="Photos on the website's pages. Product, blog and team photos are changed on those records."
      />
      <ListToolbar
        search={{ placeholder: "Search by where it shows…" }}
        filters={[
          {
            param: "group",
            label: "Page",
            kind: "select",
            options: groups.map((g) => ({ value: g, label: g })),
          },
          {
            param: "status",
            label: "Status",
            kind: "pills",
            options: [{ value: "edited", label: "Replaced" }],
          },
        ]}
        total={matching.length}
        countLabel={`${matching.length} ${matching.length === 1 ? "photo" : "photos"}`}
      />
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.slot}
        empty="No photo matches that."
        emptyIcon={ImageIcon}
        emptyDescription="Try another word or page."
        minWidth={640}
      />
      <Pagination
        page={query.page}
        pages={pages}
        total={matching.length}
        pageSize={query.pageSize}
        noun="photos"
      />
    </div>
  );
}
