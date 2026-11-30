import { ChevronDown, History, UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { listHref, type ListQuery } from "@/lib/admin/list-params";
import { AUDIT_LIST, type AuditEvent } from "@/lib/services/audit-log.service";
import { auditChanges, auditValue } from "@/lib/audit/presentation";
import { StatusBadge } from "@/components/admin/ui/status-badge";

const BASE = "/admin/company/audit-log";

function Snapshot({ value }: { value: unknown }) {
  return (
    <pre className="bg-muted/50 max-h-80 overflow-auto rounded-md border p-3 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap">
      {auditValue(value)}
    </pre>
  );
}

export function AuditEventRow({
  event,
  query,
}: {
  event: AuditEvent;
  query: ListQuery;
}) {
  const hasBefore = event.before !== undefined;
  const hasAfter = event.after !== undefined;
  const changes =
    hasBefore && hasAfter ? auditChanges(event.before, event.after) : [];
  const time = new Date(event.createdAt);
  const destructive =
    /(^|[._])(delete|remove|purge|revoke|reject)([._]|$)/i.test(event.action);
  const recordHref = event.entityId
    ? listHref(BASE, query, AUDIT_LIST, {
        q: "",
        page: 1,
        filters: {
          type: event.entityType,
          entityId: event.entityId,
          actor: undefined,
          action: undefined,
          from: undefined,
          to: undefined,
        },
      })
    : null;

  return (
    <li>
      <details className="group/event">
        <summary className="hover:bg-muted/40 focus-visible:ring-ring grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-3 px-4 py-4 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:grid-cols-[1.15fr_1.4fr_1.1fr_1fr_auto] [&::-webkit-details-marker]:hidden">
          <div className="min-w-0">
            <time
              dateTime={event.createdAt}
              className="text-foreground block text-sm tabular-nums"
            >
              {time.toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Dhaka",
              })}
            </time>
            <span className="text-muted-foreground text-xs tabular-nums">
              {time.toLocaleTimeString("en-GB", {
                hour12: false,
                timeZone: "Asia/Dhaka",
              })}{" "}
              BST
            </span>
          </div>
          <div className="col-start-1 min-w-0 sm:col-start-auto">
            <StatusBadge tone={destructive ? "danger" : "neutral"} dot={false}>
              {event.action}
            </StatusBadge>
            <span className="text-muted-foreground mt-1 block truncate text-xs">
              {event.entityType}
            </span>
          </div>
          <div className="col-start-1 min-w-0 sm:col-start-auto">
            <span className="text-foreground block truncate text-sm font-medium">
              {event.actorName}
            </span>
            <span className="text-muted-foreground block truncate text-xs">
              {event.actorEmail ??
                (event.actorId
                  ? "User record unavailable"
                  : "Automated or unattributed event")}
            </span>
          </div>
          <div className="text-muted-foreground col-start-1 min-w-0 sm:col-start-auto">
            <span
              className="block truncate font-mono text-xs"
              title={event.entityId ?? undefined}
            >
              {event.entityId ?? "No record ID"}
            </span>
            <span className="mt-1 block font-mono text-xs">
              {event.ip ?? "IP not recorded"}
            </span>
          </div>
          <span className="text-muted-foreground col-start-2 row-start-1 flex items-center gap-1 text-xs sm:col-start-auto sm:row-start-auto">
            <span className="sr-only">
              Details for {event.action} at {event.createdAt}
            </span>
            <span aria-hidden className="hidden lg:inline">
              Details
            </span>
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform group-open/event:rotate-180"
            />
          </span>
        </summary>

        <div className="bg-muted/20 space-y-5 border-t px-4 py-5 sm:px-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Event ID", event.id],
              ["Actor ID", event.actorId ?? "Not recorded"],
              [
                "Record",
                `${event.entityType}${event.entityId ? ` / ${event.entityId}` : ""}`,
              ],
              ["Timestamp (UTC)", event.createdAt],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-muted-foreground mb-1 text-xs">{label}</dt>
                <dd className="font-mono text-xs leading-relaxed break-all select-text">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-4 text-sm">
            {recordHref && (
              <Link
                href={recordHref}
                className="text-primary inline-flex items-center gap-1.5 font-medium hover:underline"
              >
                <History aria-hidden className="size-4" />
                View record history
              </Link>
            )}
            {event.actorId && (
              <Link
                href={listHref(BASE, query, AUDIT_LIST, {
                  q: "",
                  page: 1,
                  filters: { actor: event.actorId },
                })}
                className="text-primary inline-flex items-center gap-1.5 font-medium hover:underline"
              >
                <UserRound aria-hidden className="size-4" />
                Filter by this actor
              </Link>
            )}
          </div>

          {hasBefore && hasAfter && (
            <section aria-label="Field comparison" className="space-y-2">
              <h3 className="text-sm font-semibold">
                Field comparison{" "}
                <span className="text-muted-foreground font-normal">
                  ({changes.length} different{" "}
                  {changes.length === 1 ? "field" : "fields"})
                </span>
              </h3>
              <p className="text-muted-foreground text-xs">
                Compares the recorded snapshots. A missing field may mean it was
                not captured in this event.
              </p>
              {changes.length ? (
                <div className="overflow-x-auto rounded-md border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-medium">
                          Field
                        </th>
                        <th scope="col" className="px-3 py-2 font-medium">
                          Before
                        </th>
                        <th scope="col" className="px-3 py-2 font-medium">
                          After
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {changes.slice(0, 150).map((change) => (
                        <tr key={change.field} className="align-top">
                          <th
                            scope="row"
                            className="max-w-56 px-3 py-3 font-mono text-xs font-normal break-all"
                          >
                            {change.field}
                          </th>
                          <td className="max-w-md min-w-48 px-3 py-3">
                            <Snapshot value={change.before} />
                          </td>
                          <td className="max-w-md min-w-48 px-3 py-3">
                            <Snapshot value={change.after} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  No visible differences in the recorded data.
                </p>
              )}
              {changes.length > 150 && (
                <p className="text-muted-foreground text-xs">
                  Showing the first 150 fields. See the snapshots below for more
                  context.
                </p>
              )}
            </section>
          )}

          {hasBefore || hasAfter ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="min-w-0 space-y-2">
                <h3 className="text-sm font-semibold">Before snapshot</h3>
                <Snapshot value={event.before} />
              </section>
              <section className="min-w-0 space-y-2">
                <h3 className="text-sm font-semibold">After / recorded data</h3>
                <Snapshot value={event.after} />
              </section>
            </div>
          ) : (
            <p className="text-muted-foreground rounded-md border border-dashed p-4 text-sm">
              This event records the action only. No before or after data was
              captured.
            </p>
          )}
        </div>
      </details>
    </li>
  );
}
