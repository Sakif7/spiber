import { redirect } from "next/navigation";

/** Bell rows already sent still link here. */
export default async function OldQuotationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/admin/company/sales/requests/${id}`);
}
