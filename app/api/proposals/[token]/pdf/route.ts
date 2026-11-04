import { clientIp, rateLimit } from "@/lib/auth/rate-limit";
import { currentProposalVersion } from "@/lib/services/proposal-response.service";
import { renderVersion } from "@/lib/services/sales-document.service";

export const dynamic = "force-dynamic";

/**
 * The proposal a customer was sent, as a PDF. Re-rendered from the version's own
 * snapshot like every stored document, so it is the paper they were given.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  if (!rateLimit(`proposal-pdf:${clientIp(req)}`, 20, 60_000).ok) {
    return new Response("Too many requests", { status: 429 });
  }
  const { token } = await params;
  const current = await currentProposalVersion(token);
  if (!current) return new Response("Not found", { status: 404 });

  const res = await renderVersion(current.orderId, "proposal", current.version);
  if (!res.ok) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(res.data.pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${res.data.filename.replace(/[^\w.\- ]+/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
