"use client";

import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatApiError } from "@/lib/http/form-error";

export function UndoChangeButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function undo() {
    if (!window.confirm("Put this back to what it read before this change?")) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(
        `/api/admin/company/website/history/${id}/restore`,
        { method: "POST" },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        toast.error(formatApiError(json, "Could not undo this change."));
        return;
      }
      toast.success("Undone");
      router.refresh();
    } catch {
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" disabled={busy} onClick={undo}>
      Undo
    </Button>
  );
}
