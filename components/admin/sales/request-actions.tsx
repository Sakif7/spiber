"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { DetailCard } from "@/components/admin/ui/detail";
import { FormPanelButton } from "@/components/admin/ui/form-panel";
import { SelectField } from "@/components/admin/ui/select-field";
import {
  LeadForm,
  type LeadFormValues,
  type SourceEmployee,
} from "@/components/admin/sales/lead-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatApiError } from "@/lib/http/form-error";
import type { QuotationStatus } from "@/lib/schemas/quotation";
import type { LeadMatch } from "@/lib/services/sales-request.service";

const KIND_OPTIONS = [
  { value: "consumables", label: "Consumables: a table of lines" },
  { value: "equipment", label: "Equipment: a letter for one machine" },
];

const MATCH_WORD: Record<LeadMatch["matchedBy"][number], string> = {
  phone: "same phone",
  email: "same email",
  name: "same name",
};

const NEW_LEAD = "__new";

/** Choose the client, then raise the order. Prices are typed on the order. */
function CreateOrderForm({
  requestId,
  matches,
  draft,
  employees,
  defaultKind,
}: {
  requestId: string;
  matches: LeadMatch[];
  draft: LeadFormValues | null;
  employees: SourceEmployee[];
  defaultKind: "consumables" | "equipment";
}) {
  const router = useRouter();
  const [kind, setKind] = useState<string>(defaultKind);
  const [choice, setChoice] = useState(matches[0]?.id ?? NEW_LEAD);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function raise(leadId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/company/sales/requests/${requestId}/convert`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leadId, kind }),
        },
      );
      const json = await res.json().catch(() => null);
      const orderId = json?.data?.orderId ?? json?.error?.details?.orderId;
      if ((!res.ok || !json?.ok) && !orderId) {
        setError(formatApiError(json, "Could not raise the sales order."));
        return;
      }
      toast.success("Sales order raised. Add today's prices.");
      router.push(`/admin/company/sales/orders/${orderId}`);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 pb-4">
      <div className="grid max-w-md gap-1.5">
        <Label>Paper it goes out on</Label>
        <SelectField
          ariaLabel="Paper it goes out on"
          value={kind}
          onChange={setKind}
          options={KIND_OPTIONS}
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Who is this for?</legend>
        {matches.map((m) => (
          <label
            key={m.id}
            className="border-border hover:bg-accent flex cursor-pointer items-start gap-2 rounded-md border p-3"
          >
            <input
              type="radio"
              name="lead-choice"
              className="accent-primary mt-1"
              checked={choice === m.id}
              onChange={() => setChoice(m.id)}
            />
            <span className="min-w-0">
              <span className="block font-medium">
                {m.organisation}{" "}
                <span className="font-mono text-xs">{m.code}</span>
              </span>
              <span className="text-muted-foreground block text-xs">
                {m.contactName} ·{" "}
                {m.matchedBy.map((w) => MATCH_WORD[w]).join(", ")}
              </span>
            </span>
          </label>
        ))}
        <label className="border-border hover:bg-accent flex cursor-pointer items-start gap-2 rounded-md border p-3">
          <input
            type="radio"
            name="lead-choice"
            className="accent-primary mt-1"
            checked={choice === NEW_LEAD}
            onChange={() => setChoice(NEW_LEAD)}
          />
          <span className="min-w-0">
            <span className="block font-medium">A new client</span>
            <span className="text-muted-foreground block text-xs">
              Filled in from the request. Check it before saving.
            </span>
          </span>
        </label>
      </fieldset>

      {matches.length > 0 && choice !== NEW_LEAD && (
        <p className="text-muted-foreground text-xs">
          The client&apos;s details stay as they are. Compare them with the
          request and edit the lead if they have moved.
        </p>
      )}

      {error && (
        <p role="alert" className="text-destructive m-0 text-sm">
          {error}
        </p>
      )}

      {choice === NEW_LEAD ? (
        draft && (
          <LeadForm
            lead={draft}
            employees={employees}
            saveLabel="Create client and sales order"
            onCreated={raise}
          />
        )
      ) : (
        <Button
          type="button"
          className="w-fit"
          disabled={busy}
          onClick={() => raise(choice)}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Raising…" : "Create sales order"}
        </Button>
      )}
    </div>
  );
}

/** The next step on a request, and a place to leave a note. */
export function RequestActions({
  requestId,
  status,
  order,
  matches,
  draft,
  employees,
  defaultKind,
}: {
  requestId: string;
  status: QuotationStatus;
  /** The live sales order it became, if any. */
  order: { id: string; number: string; status: string } | null;
  matches: LeadMatch[];
  draft: LeadFormValues | null;
  employees: SourceEmployee[];
  defaultKind: "consumables" | "equipment";
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function call(path: string, body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/company/sales/requests/${requestId}/${path}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(formatApiError(json, "That did not work."));
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DetailCard title="Next step">
        {order ? (
          <div className="grid gap-2">
            <p className="text-muted-foreground">
              Sales order <span className="font-mono">{order.number}</span> ·{" "}
              {order.status}
            </p>
            <Button asChild className="w-fit gap-1.5">
              <Link href={`/admin/company/sales/orders/${order.id}`}>
                <FileSpreadsheet className="size-4" aria-hidden />
                Open the sales order
              </Link>
            </Button>
          </div>
        ) : status === "lost" ? (
          <div className="grid gap-2">
            <p className="text-muted-foreground">This request is closed.</p>
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              disabled={busy}
              onClick={() => call("status", { to: "new" })}
            >
              Reopen
            </Button>
          </div>
        ) : (
          <div className="grid gap-2">
            <p className="text-muted-foreground">
              Choose the client and raise a sales order. You type today&apos;s
              prices on the order, then send the proposal.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <FormPanelButton
                label="Create sales order"
                title="Create sales order"
                description="The lead this request belongs to, and the paper it goes out on."
                icon={false}
              >
                <CreateOrderForm
                  requestId={requestId}
                  matches={matches}
                  draft={draft}
                  employees={employees}
                  defaultKind={defaultKind}
                />
              </FormPanelButton>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Close this request without an order?")) {
                    call("status", { to: "lost" });
                  }
                }}
              >
                Close request
              </Button>
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="text-destructive m-0 text-sm">
            {error}
          </p>
        )}
      </DetailCard>

      <DetailCard title="Add a note">
        <Textarea
          rows={3}
          value={note}
          aria-label="Note"
          onChange={(e) => setNote(e.target.value)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={busy || !note.trim()}
          onClick={async () => {
            if (await call("note", { body: note })) setNote("");
          }}
        >
          Save note
        </Button>
      </DetailCard>
    </>
  );
}
