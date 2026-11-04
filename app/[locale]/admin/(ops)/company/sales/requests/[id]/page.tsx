import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { requireSuperAdmin } from "@/lib/auth/guard";
import {
  DetailCard,
  DetailLayout,
  DetailMeta,
  DetailProse,
  DetailRow,
} from "@/components/admin/ui/detail";
import { EditorHeader } from "@/components/admin/ui/form-shell";
import { StatusBadge } from "@/components/admin/ui/status-badge";
import { RequestActions } from "@/components/admin/sales/request-actions";
import { activeEmployeeOptions } from "@/lib/repositories/expenses.repo";
import { getQuotationByIdLean } from "@/lib/repositories/quotations.repo";
import { getSalesOrderById } from "@/lib/repositories/sales.repo";
import {
  leadDraftFor,
  leadMatchesFor,
} from "@/lib/services/sales-request.service";
import { REQUEST_STATUS_LABEL } from "@/lib/schemas/quotation";
import { SALES_ORDER_STATUS_LABEL } from "@/lib/schemas/sales-order";
import { localize } from "@/lib/schemas/localized";
import { asLocale } from "@/lib/i18n/intl-locale";
import { formatBDT } from "@/lib/money";
import { cn } from "@/lib/cn";

export const dynamic = "force-dynamic";

/** One customer's request: who is asking, for what, and the step that follows. */
export default async function SalesRequestPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!(await requireSuperAdmin())) return null;

  const q = await getQuotationByIdLean(id).catch(() => null);
  if (!q) notFound();

  const order = q.salesOrderId
    ? await getSalesOrderById(String(q.salesOrderId))
    : null;
  // A cancelled order can be raised again; a live one is the next step.
  const liveOrder = order && order.status !== "cancelled" ? order : null;
  const [matches, draft, employees] = liveOrder
    ? [[], null, []]
    : await Promise.all([
        leadMatchesFor(q),
        leadDraftFor(q),
        activeEmployeeOptions().catch(() => []),
      ]);

  return (
    <div className="space-y-4">
      <div className="grid gap-1">
        <EditorHeader
          backHref="/admin/company/sales/requests"
          backLabel="Requests"
          title={q.contact.organization || q.contact.name}
        />
        <DetailMeta>
          <span className="font-mono">{q.quotationNumber}</span> ·{" "}
          {q.items.length} item{q.items.length === 1 ? "" : "s"} ·{" "}
          {new Date(q.createdAt).toLocaleString("en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "Asia/Dhaka",
          })}{" "}
          <StatusBadge>{REQUEST_STATUS_LABEL[q.status]}</StatusBadge>
        </DetailMeta>
      </div>

      <DetailLayout
        aside={
          <RequestActions
            requestId={String(q._id)}
            status={q.status}
            order={
              liveOrder
                ? {
                    id: String(liveOrder._id),
                    number: liveOrder.number,
                    status: SALES_ORDER_STATUS_LABEL[liveOrder.status],
                  }
                : null
            }
            matches={matches}
            draft={draft}
            employees={employees}
            defaultKind={q.items.length === 1 ? "equipment" : "consumables"}
          />
        }
      >
        <DetailCard title="Who is asking">
          <DetailRow label="Organisation">
            {q.contact.organization || "—"}
          </DetailRow>
          <DetailRow label="Contact">{q.contact.name}</DetailRow>
          {q.contact.designation && (
            <DetailRow label="Addressed to">{q.contact.designation}</DetailRow>
          )}
          {q.contact.department && (
            <DetailRow label="Department">{q.contact.department}</DetailRow>
          )}
          <DetailRow label="Phone">{q.contact.phone || "—"}</DetailRow>
          <DetailRow label="Email">{q.contact.email}</DetailRow>
          <DetailRow label="Deliver to">
            {[
              q.deliveryLocation.address,
              q.deliveryLocation.city,
              q.deliveryLocation.district,
            ]
              .filter(Boolean)
              .join(", ")}
          </DetailRow>
          {q.timeline && <DetailRow label="Timeline">{q.timeline}</DetailRow>}
        </DetailCard>

        <DetailCard title="What they asked for">
          {q.items.map((it, i) => (
            <div
              key={i}
              className={cn(
                "flex justify-between gap-3",
                i > 0 && "border-border border-t pt-2",
              )}
            >
              <span className="min-w-0">
                {localize(it.productSnapshot.name, asLocale(locale))}
                {it.productSnapshot.variantOptions &&
                it.productSnapshot.variantOptions.length > 0
                  ? ` (${it.productSnapshot.variantOptions.map((o) => o.value).join(" · ")})`
                  : ""}
                <span className="text-muted-foreground ml-2 font-mono text-xs">
                  {it.productSnapshot.sku}
                </span>
                {it.productSnapshot.priceMinor != null && (
                  <span className="text-muted-foreground mt-0.5 block text-xs tabular-nums">
                    List {formatBDT(it.productSnapshot.priceMinor)}
                    {it.productSnapshot.floorPriceMinor != null
                      ? ` · Floor ${formatBDT(it.productSnapshot.floorPriceMinor)}`
                      : ""}
                  </span>
                )}
              </span>
              <strong className="text-foreground shrink-0 tabular-nums">
                × {it.quantity}
              </strong>
            </div>
          ))}
        </DetailCard>

        {q.notes && (
          <DetailCard title="Their note">
            <DetailProse>{q.notes}</DetailProse>
          </DetailCard>
        )}

        {/* Requests from before they became sales orders were answered here. */}
        {q.quote?.amountMinor != null && (
          <DetailCard title="Quote sent by hand">
            <DetailRow label="Amount">
              <span className="tabular-nums">
                {formatBDT(q.quote.amountMinor)}
              </span>
            </DetailRow>
            {q.quote.validUntil && (
              <DetailRow label="Valid until">
                {new Date(q.quote.validUntil).toLocaleDateString("en-GB")}
              </DetailRow>
            )}
            {q.quote.note && <DetailProse>{q.quote.note}</DetailProse>}
            {q.quote.fileKey && (
              <a
                href={`/api/media/quotation/${String(q._id)}`}
                target="_blank"
                rel="noreferrer"
                className="text-primary font-medium hover:underline"
              >
                View attached PDF
              </a>
            )}
          </DetailCard>
        )}

        {q.activity.length > 0 && (
          <DetailCard title="Notes">
            {q.activity.map((n, i) => (
              <div key={i} className="grid gap-0.5">
                <span className="text-foreground">{n.body}</span>
                <span className="text-muted-foreground text-xs">
                  {new Date(n.at).toLocaleString("en-GB")}
                </span>
              </div>
            ))}
          </DetailCard>
        )}
      </DetailLayout>
    </div>
  );
}
