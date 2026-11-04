import { redirect } from "next/navigation";

/** Requests moved to Company › Sales when they began to become sales orders. */
export default function OldQuotationsPage() {
  redirect("/admin/company/sales/requests");
}
