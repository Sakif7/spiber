"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAfterSave } from "@/components/admin/ui/form-panel";
import { SingleImageField } from "@/components/admin/upload-fields";
import { Button } from "@/components/ui/button";
import { formatApiError } from "@/lib/http/form-error";

/** Replace one named photo, or put the original back. */
export function SiteImageForm({
  slot,
  current,
  original,
}: {
  slot: string;
  current: string;
  original: string;
}) {
  const afterSave = useAfterSave();
  const [src, setSrc] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/company/website/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "image", key: slot, src: next }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const msg = formatApiError(json, "Could not save this photo.");
        setError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Saved. It is live now.");
      afterSave(null);
    } catch {
      setError("Network error.");
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 pb-4">
      <div className="border-border bg-muted relative aspect-video w-full max-w-md overflow-hidden rounded-md border">
        {src && (
          <Image
            src={src}
            alt=""
            fill
            sizes="28rem"
            style={{ objectFit: "contain" }}
          />
        )}
      </div>
      <SingleImageField value={src} onChange={setSrc} label="Upload a photo" />
      {error && (
        <p role="alert" className="text-destructive m-0 text-sm">
          {error}
        </p>
      )}
      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4">
        <Button
          type="button"
          disabled={busy || !src || src === current}
          onClick={() => save(src)}
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Saving…" : "Save"}
        </Button>
        {current !== original && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => save("")}
          >
            Back to original
          </Button>
        )}
      </div>
    </div>
  );
}
