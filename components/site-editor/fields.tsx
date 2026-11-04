"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  LocalizedInput,
  type LocalizedValue,
} from "@/components/admin/ui/localized-input";
import { SingleImageField } from "@/components/admin/upload-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { humanize } from "@/lib/site-content/catalogue";
import type { TextEntry } from "@/lib/site-content/fields";
import { SITE_PAGES } from "@/lib/site-content/pages";
import type { PhotoView } from "@/lib/services/site-content.service";
import { WEBSITE_API, call, useDraftSave, useEditor } from "./editor-context";

const CONTENT_API = `${WEBSITE_API}/content`;

/** "ctaLabel" → "Cta label"; a position in a list has no name of its own. */
export function fieldLabel(key: string): string {
  const last = key.slice(key.lastIndexOf(".") + 1);
  return /^\d+$/.test(last) ? "Text" : humanize(last);
}

/** Pages a link can point at, offered while typing one. */
export function SitePathOptions({ id }: { id: string }) {
  return (
    <datalist id={id}>
      {SITE_PAGES.filter((p) => !p.path.includes(":")).map((p) => (
        <option key={p.id} value={p.path}>
          {p.label}
        </option>
      ))}
    </datalist>
  );
}

export function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-destructive m-0 text-xs">
      {message} Not saved until this is fixed.
    </p>
  );
}

/** One text or link, in every language. Saved as a draft as it is typed. */
export function TextField({
  entry,
  focused,
}: {
  entry: TextEntry;
  focused?: boolean;
}) {
  const { locale, post, reload } = useEditor();
  const { save, error } = useDraftSave(CONTENT_API);
  const [values, setValues] = useState<LocalizedValue>(entry.values);
  const isLink = entry.input === "href";
  const label = fieldLabel(entry.key);

  function change(next: LocalizedValue) {
    if (!isLink) {
      const before = values[locale] ?? "";
      const after = next[locale] ?? "";
      if (before !== after) {
        post({ type: "patch-text", key: entry.key, prev: before, next: after });
      }
    }
    setValues(next);
    save({ kind: "text", key: entry.key, values: next });
  }

  async function backToOriginal() {
    const result = await call(
      `${CONTENT_API}?key=${encodeURIComponent(entry.key)}`,
      { method: "DELETE" },
    );
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    reload();
  }

  const isOriginal =
    (values.en ?? "") === entry.originals.en &&
    (values.bn ?? "") === entry.originals.bn &&
    (values.ja ?? "") === entry.originals.ja;
  const staleTranslations =
    !isLink &&
    values.en !== entry.values.en &&
    (values.bn === entry.values.bn || values.ja === entry.values.ja);

  return (
    <div className="grid gap-1.5">
      {isLink ? (
        <div className="grid gap-1.5">
          <Label htmlFor={`link-${entry.key}`}>{label}</Label>
          <Input
            id={`link-${entry.key}`}
            list="site-paths"
            autoFocus={focused}
            value={values.en ?? ""}
            onChange={(e) =>
              change({
                en: e.target.value,
                bn: e.target.value,
                ja: e.target.value,
              })
            }
          />
        </div>
      ) : (
        <LocalizedInput
          stacked
          label={label}
          value={values}
          onChange={change}
          textarea={entry.input === "paragraph"}
          rows={4}
          focusLocale={focused ? locale : undefined}
          highlightLocale={locale}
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
          The other languages still say the old text.
        </p>
      )}
      <FieldError message={error} />
      {!isOriginal && (
        <div>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-muted-foreground h-auto p-0 text-xs"
            onClick={backToOriginal}
          >
            Back to original
          </Button>
        </div>
      )}
    </div>
  );
}

/** One named photo. A new upload is a draft like any other change. */
export function PhotoField({ photo }: { photo: PhotoView }) {
  const { reload } = useEditor();
  const { save, error } = useDraftSave(CONTENT_API);
  const [src, setSrc] = useState(photo.src);

  function change(next: string) {
    setSrc(next);
    save({ kind: "image", key: photo.slot, src: next });
  }

  async function backToOriginal() {
    const result = await call(
      `${CONTENT_API}?key=${encodeURIComponent(`image:${photo.slot}`)}`,
      { method: "DELETE" },
    );
    if (!result.ok) {
      toast.error(result.message);
      return;
    }
    reload();
  }

  return (
    <div className="grid gap-1.5">
      <Label>{photo.label}</Label>
      <SingleImageField value={src} onChange={change} label="Upload a photo" />
      <FieldError message={error} />
      {src !== photo.original && (
        <div>
          <Button
            type="button"
            variant="link"
            size="sm"
            className="text-muted-foreground h-auto p-0 text-xs"
            onClick={backToOriginal}
          >
            Back to original
          </Button>
        </div>
      )}
    </div>
  );
}
