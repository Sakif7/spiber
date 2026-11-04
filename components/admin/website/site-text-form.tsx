"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAfterSave } from "@/components/admin/ui/form-panel";
import {
  LocalizedInput,
  type LocalizedValue,
} from "@/components/admin/ui/localized-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatApiError } from "@/lib/http/form-error";
import type { TextEntry } from "@/lib/site-content/fields";

const API = "/api/admin/company/website/content";

/**
 * One text on the website, in every language. The Text list and click-to-edit on
 * the live page both open this, so an edit behaves the same from either.
 */
export function SiteTextForm({
  entry,
  initialLocale,
  onEditList,
}: {
  entry: TextEntry;
  /** The language of the page someone clicked it on. */
  initialLocale?: string;
  /** Offered when this text sits in a list entries can be added to. */
  onEditList?: () => void;
}) {
  const afterSave = useAfterSave();
  const [values, setValues] = useState<LocalizedValue>(entry.values);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLink = entry.input === "href";

  const send = async (init: RequestInit, url = API) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, init);
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const msg = formatApiError(json, "Could not save this text.");
        setError(msg);
        toast.error(msg);
        return false;
      }
      return true;
    } catch {
      setError("Network error.");
      toast.error("Network error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const saved = await send({
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "text", key: entry.key, values }),
    });
    if (!saved) return;
    toast.success("Saved. It is live now.");
    afterSave(null);
  }

  async function onReset() {
    if (!window.confirm("Put this text back to the original?")) return;
    const done = await send(
      { method: "DELETE" },
      `${API}?key=${encodeURIComponent(entry.key)}`,
    );
    if (!done) return;
    toast.success("Back to the original");
    afterSave(null);
  }

  // The usual slip: English changed and the translations still say the old thing.
  const staleTranslations =
    !isLink &&
    values.en !== entry.values.en &&
    (values.bn === entry.values.bn || values.ja === entry.values.ja);

  return (
    <form onSubmit={onSubmit} className="space-y-4 pb-4">
      {isLink ? (
        <div className="grid gap-1.5">
          <Label htmlFor={`link-${entry.key}`}>Link</Label>
          <Input
            id={`link-${entry.key}`}
            value={values.en ?? ""}
            onChange={(e) =>
              setValues({
                en: e.target.value,
                bn: e.target.value,
                ja: e.target.value,
              })
            }
          />
        </div>
      ) : (
        <LocalizedInput
          label={entry.where || entry.key}
          value={values}
          onChange={setValues}
          textarea={entry.input === "paragraph"}
          rows={5}
          initialLocale={initialLocale}
        />
      )}

      {entry.slots.length > 0 && (
        <p className="text-muted-foreground text-xs">
          Keep {entry.slots.map((s) => `{${s}}`).join(", ")} in the text: the
          site fills it in.
        </p>
      )}
      {staleTranslations && (
        <p className="text-xs text-[var(--tone-warning-fg)]">
          The other languages still say the old text. Update their tabs too, or
          visitors reading them will see it unchanged.
        </p>
      )}

      {entry.originals.en && values.en !== entry.originals.en && !isLink && (
        <p className="text-muted-foreground text-xs">
          Original: {entry.originals.en}
        </p>
      )}

      {error && (
        <p role="alert" className="text-destructive m-0 text-sm">
          {error}
        </p>
      )}

      <div className="border-border flex flex-wrap items-center gap-3 border-t pt-4">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Saving…" : "Save"}
        </Button>
        {entry.resettable && (
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onReset}
          >
            Back to original
          </Button>
        )}
        {onEditList && (
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onEditList}
          >
            Add or remove entries
          </Button>
        )}
      </div>
    </form>
  );
}
