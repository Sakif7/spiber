import { setRequestLocale } from "next-intl/server";
import {
  Clock3,
  History,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  loadAuditLog,
  parseAuditQuery,
} from "@/lib/services/audit-log.service";
import type { SearchParamsInput } from "@/lib/admin/list-params";
import { AdminPageHeader } from "@/components/admin/ui/page-header";
import { StatCard } from "@/components/admin/ui/stat-card";
import { SectionCard } from "@/components/admin/ui/section-card";
import {
  ListToolbar,
  type FilterDef,
} from "@/components/admin/ui/list-toolbar";
import { Pagination } from "@/components/admin/ui/pagination";
import { EmptyState } from "@/components/admin/ui/empty-state";
import { AuditEventRow } from "@/components/admin/company/audit-event";
import { AuditRefresh } from "@/components/admin/company/audit-refresh";

export const dynamic = "force-dynamic";

export default async function AuditLogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParamsInput>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Check in the page before querying: a layout alone does not protect RSC data.
  if (!(await requireSuperAdmin()))
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Audit log" />
        <div className="bg-card flex items-start gap-3 rounded-lg border p-4">
          <ShieldAlert
            aria-hidden
            className="text-destructive mt-0.5 size-5 shrink-0"
          />
          <p className="text-sm">
            The audit log is restricted to <strong>super admins</strong> because
            it includes internal company and staff activity.
          </p>
        </div>
      </div>
    );

  const query = parseAuditQuery(await searchParams);
  let data: Awaited<ReturnType<typeof loadAuditLog>>;
  try {
    data = await loadAuditLog(query);
  } catch {
    return (
      <div className="space-y-4">
        <AdminPageHeader title="Audit log" action={<AuditRefresh />} />
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/5 rounded-lg border p-5"
        >
          <p className="font-semibold">The audit log could not be loaded.</p>
          <p className="text-muted-foreground mt-1 text-sm">
            The database may be unavailable. Refresh to try again.
          </p>
        </div>
      </div>
    );
  }
  const filters: FilterDef[] = [
    {
      param: "actor",
      label: "Actor",
      kind: "select",
      allLabel: "All actors",
      options: [
        { value: "system", label: "System / actor not recorded" },
        ...data.actorOptions,
      ],
    },
    {
      param: "action",
      label: "Action",
      kind: "select",
      allLabel: "All actions",
      options: data.actions.map((value) => ({ value, label: value })),
    },
    {
      param: "type",
      label: "Record type",
      kind: "select",
      allLabel: "All types",
      options: data.entityTypes.map((value) => ({ value, label: value })),
    },
    ...(query.filters.entityId
      ? [
          {
            param: "entityId",
            label: "Record ID",
            kind: "select" as const,
            allLabel: "All records",
            options: [
              { value: query.filters.entityId, label: query.filters.entityId },
            ],
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Audit log"
        description="Trace recorded activity across the company and its operations."
        action={<AuditRefresh />}
      />
      <div className="text-muted-foreground flex items-start gap-2 text-sm">
        <ShieldCheck
          aria-hidden
          className="text-primary mt-0.5 size-4 shrink-0"
        />
        <p>
          Super admin access · Read only · Dates and times in Bangladesh time
          (UTC+06:00)
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Matching events"
          value={data.total.toLocaleString("en-GB")}
          icon={History}
          hint="Across the current search and filters"
        />
        <StatCard
          label="In the last 24 hours"
          value={data.recent.toLocaleString("en-GB")}
          icon={Clock3}
          tone="info"
          hint="Matching events in the past 24 hours"
        />
        <StatCard
          label="Identified actors"
          value={data.actorCount.toLocaleString("en-GB")}
          icon={Users}
          tone="neutral"
          hint="Distinct user IDs in the matching events"
        />
        <StatCard
          label="Record types"
          value={data.typeCount.toLocaleString("en-GB")}
          icon={Layers}
          tone="neutral"
          hint="Types represented in the matching events"
        />
      </div>
      <SectionCard
        title="Activity history"
        description="Expand an event to inspect its metadata and recorded changes."
        bodyClassName="space-y-4 p-0"
      >
        <div className="px-4 pt-4">
          <ListToolbar
            search={{
              placeholder: "Search action, person, record ID or IP…",
              ariaLabel: "Search audit log",
            }}
            filters={filters}
            dateRange
            total={data.total}
            countLabel={`${data.total.toLocaleString("en-GB")} events`}
            sort={{
              options: [{ value: "date", label: "Time", defaultDir: "desc" }],
            }}
            currentSort={{ key: query.sort, dir: query.dir }}
          />
        </div>
        <div>
          <div
            aria-hidden
            className="bg-muted/40 text-muted-foreground hidden grid-cols-[1.15fr_1.4fr_1.1fr_1fr_auto] gap-3 border-y px-4 py-2 text-xs font-medium sm:grid"
          >
            <span>When · BST</span>
            <span>Action / record type</span>
            <span>Actor</span>
            <span>Record ID / IP</span>
            <span className="w-4 lg:w-16" />
          </div>
          {data.rows.length ? (
            <ol aria-label="Audit events" className="divide-y border-b">
              {data.rows.map((event) => (
                <AuditEventRow key={event.id} event={event} query={query} />
              ))}
            </ol>
          ) : (
            <EmptyState
              icon={History}
              title="No events found"
              description="No recorded activity matches this view. Try changing the filters or clearing the search."
            />
          )}
        </div>
        <div className="px-4 pb-4">
          <Pagination
            page={data.page}
            pages={data.pages}
            total={data.total}
            pageSize={query.pageSize}
            noun="events"
          />
        </div>
      </SectionCard>
      <details className="bg-card rounded-lg border p-4 text-sm">
        <summary className="cursor-pointer font-medium">
          About these records
        </summary>
        <div className="text-muted-foreground mt-3 max-w-3xl space-y-2 leading-relaxed">
          <p>
            The log includes events explicitly recorded by the application. It
            is not a complete record of every page visit or user action. Actor
            names and emails reflect the current user profile.
          </p>
          <p>
            An event may contain a before snapshot, an after snapshot,
            additional context, or just the action itself. Missing information
            means it was not captured; an event alone does not confirm the
            outcome of an external operation.
          </p>
          <p>
            Some background jobs and older events have no actor or IP address.
            Repeated protected-document views by the same person are grouped
            into a five-minute window.
          </p>
          <p>
            Credential fields are redacted in this view. Large snapshots are
            shortened for readability. This page does not edit or delete audit
            records.
          </p>
        </div>
      </details>
    </div>
  );
}
