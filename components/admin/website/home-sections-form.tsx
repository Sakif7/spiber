"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { EditorForm, SaveBar } from "@/components/admin/ui/form-shell";
import { useUnsavedGuard } from "@/components/admin/ui/unsaved-changes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatApiError } from "@/lib/http/form-error";

type Row = { id: string; label: string; locked: boolean; visible: boolean };

/** Show, hide and reorder the sections of the home page. */
export function HomeSectionsForm({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(rows) !== JSON.stringify(initial);

  const move = (from: number, to: number) =>
    setRows((list) => {
      const next = [...list];
      const [row] = next.splice(from, 1);
      next.splice(to, 0, row);
      return next;
    });

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/company/website/home-sections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: rows
            .filter((r) => !r.locked)
            .map((r) => ({ id: r.id, visible: r.visible })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(formatApiError(json, "Could not save the sections."));
        return;
      }
      toast.success("Saved. It is live now.");
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  useUnsavedGuard(dirty, save);

  return (
    <EditorForm className="max-w-2xl">
      <Card className="gap-0 p-0">
        {rows.map((r, i) => (
          <div
            key={r.id}
            className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Switch
                id={`section-${r.id}`}
                checked={r.visible}
                disabled={r.locked}
                onCheckedChange={(visible) =>
                  setRows((list) =>
                    list.map((x) => (x.id === r.id ? { ...x, visible } : x)),
                  )
                }
              />
              <Label htmlFor={`section-${r.id}`}>{r.label}</Label>
              {r.locked && (
                <span className="text-muted-foreground text-xs">
                  Always first
                </span>
              )}
            </div>
            {!r.locked && (
              <span className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${r.label} up`}
                  disabled={i <= 1}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp className="size-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Move ${r.label} down`}
                  disabled={i === rows.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown className="size-3.5" />
                </Button>
              </span>
            )}
          </div>
        ))}
      </Card>
      <SaveBar
        saving={saving}
        onSave={save}
        saveLabel="Save sections"
        error={error}
        disabled={!dirty}
      />
    </EditorForm>
  );
}
