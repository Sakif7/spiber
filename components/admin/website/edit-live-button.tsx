"use client";

import { useState } from "react";
import { MousePointerClick } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Turn on click-to-edit for this browser, and go to the home page to use it. */
export function EditLiveButton() {
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    const res = await fetch("/api/admin/company/website/edit-mode", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: true }),
    }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      toast.error("Could not start editing. Try again.");
      return;
    }
    window.location.assign("/");
  }

  return (
    <Button size="sm" className="gap-1.5" disabled={busy} onClick={start}>
      <MousePointerClick className="size-4" aria-hidden />
      {busy ? "Opening…" : "Edit on the live site"}
    </Button>
  );
}
