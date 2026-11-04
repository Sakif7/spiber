import { TONE_EDGE, TONE_FILL, TONE_TEXT } from "@/components/admin/ui/tone";
import { cn } from "@/lib/cn";
import { formatBDT } from "@/lib/money";
import type { ISalesOrder } from "@/lib/models/salesOrder";

/**
 * What the customer said on the proposal's page. An acceptance is what the
 * invoice waits on, so it says plainly when it no longer covers the order.
 */
export function CustomerResponseNotice({
  response,
  latestVersion,
  currentTotalMinor,
}: {
  response: NonNullable<ISalesOrder["customerResponse"]>;
  latestVersion: number | null;
  currentTotalMinor: number;
}) {
  const accepted = response.kind === "accepted";
  const when = new Date(response.at).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });
  const who = response.name ? `${response.name}, ` : "";
  const outdated =
    latestVersion !== response.proposalVersion ||
    response.totalMinor !== currentTotalMinor;
  const tone = accepted && !outdated ? "success" : "warning";

  return (
    <div
      className={cn(
        "-mt-2 grid gap-1 rounded-md border px-3 py-2",
        TONE_EDGE[tone],
        TONE_FILL[tone],
        TONE_TEXT[tone],
      )}
    >
      <p className="m-0 font-medium">
        {accepted
          ? `The customer accepted proposal v${response.proposalVersion} at ${formatBDT(response.totalMinor)}.`
          : `The customer asked for changes to proposal v${response.proposalVersion}.`}
      </p>
      {response.note && <p className="m-0">“{response.note}”</p>}
      <p className="m-0 text-xs">
        {who}
        {when}
      </p>
      {accepted && outdated && (
        <p className="m-0">
          The order has changed since then, so this acceptance does not cover
          it. Generate a new proposal and send it again.
        </p>
      )}
    </div>
  );
}
