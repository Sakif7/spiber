"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAfterSave } from "@/components/admin/ui/form-panel";
import {
  LocalizedInput,
  type LocalizedValue,
} from "@/components/admin/ui/localized-input";
import { SingleImageField } from "@/components/admin/upload-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatApiError } from "@/lib/http/form-error";
import { DEFAULT_PHOTO_FOCUS } from "@/lib/team";

/** What the edit panel prefills from. */
export type TeamMemberInitial = {
  name?: string;
  role?: LocalizedValue;
  bio?: LocalizedValue;
  photo?: string;
  focusX?: number;
  focusY?: number;
  zoom?: number;
  onHome?: boolean;
  linkedinUrl?: string;
  email?: string;
  order?: number;
  published?: boolean;
};

const LIST_HREF = "/admin/company/website/team";

/** A labelled slider for one axis of the photo crop. */
function FocusSlider({
  id,
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-primary w-full"
      />
    </div>
  );
}

export function TeamMemberForm({
  id,
  initial = {},
}: {
  id?: string;
  initial?: TeamMemberInitial;
}) {
  const afterSave = useAfterSave();
  const [name, setName] = useState(initial.name ?? "");
  const [role, setRole] = useState<LocalizedValue>(initial.role ?? {});
  const [bio, setBio] = useState<LocalizedValue>(initial.bio ?? {});
  const [photo, setPhoto] = useState(initial.photo ?? "");
  const [focusX, setFocusX] = useState(initial.focusX ?? DEFAULT_PHOTO_FOCUS.x);
  const [focusY, setFocusY] = useState(initial.focusY ?? DEFAULT_PHOTO_FOCUS.y);
  const [zoom, setZoom] = useState(initial.zoom ?? DEFAULT_PHOTO_FOCUS.zoom);
  const [onHome, setOnHome] = useState(initial.onHome ?? false);
  const [linkedinUrl, setLinkedinUrl] = useState(initial.linkedinUrl ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [order, setOrder] = useState(String(initial.order ?? 0));
  const [published, setPublished] = useState(initial.published ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        id
          ? `/api/admin/company/website/team/${id}`
          : "/api/admin/company/website/team",
        {
          method: id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            role: { en: role.en ?? "", bn: role.bn ?? "", ja: role.ja ?? "" },
            bio: { en: bio.en ?? "", bn: bio.bn ?? "", ja: bio.ja ?? "" },
            photo,
            focusX,
            focusY,
            zoom,
            onHome,
            linkedinUrl,
            email,
            order: Number(order) || 0,
            published,
          }),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        const msg = formatApiError(json, "Could not save this person.");
        setError(msg);
        toast.error(msg);
        return;
      }
      toast.success("Managing body updated");
      afterSave(id ? null : LIST_HREF);
    } catch {
      setError("Network error.");
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!id || !window.confirm("Remove this person from the website?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/company/website/team/${id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        toast.error(formatApiError(json, "Could not remove this person."));
        return;
      }
      toast.success("Removed from the website");
      afterSave(LIST_HREF);
    } catch {
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-1.5">
        <Label htmlFor="team-name">Full name</Label>
        <Input
          id="team-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="As it should read on the website"
        />
      </div>

      <LocalizedInput
        label="Title"
        required
        value={role}
        onChange={setRole}
        placeholder="e.g. Director · CFO"
      />
      <LocalizedInput
        label="Short bio"
        textarea
        value={bio}
        onChange={setBio}
        hint="Shown when a visitor points at the card. Leave blank to show none."
      />

      <div className="grid gap-1.5">
        <Label>Photo</Label>
        <SingleImageField value={photo} onChange={setPhoto} />
      </div>

      {photo && (
        <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
          {/* Same proportions as the card on the website. */}
          <div className="border-border relative aspect-[232/280] w-[150px] overflow-hidden rounded-lg border">
            <Image
              src={photo}
              alt=""
              fill
              sizes="150px"
              style={{
                objectFit: "cover",
                objectPosition: `${focusX}% ${focusY}%`,
                transform: zoom > 1 ? `scale(${zoom})` : undefined,
                transformOrigin: `${focusX}% ${focusY}%`,
              }}
            />
          </div>
          <div className="grid content-start gap-3">
            <FocusSlider
              id="team-zoom"
              label="Zoom in"
              value={zoom}
              onChange={setZoom}
              min={1}
              max={3}
              step={0.05}
            />
            <FocusSlider
              id="team-focus-y"
              label="Move up or down"
              value={focusY}
              onChange={setFocusY}
              min={0}
              max={100}
              step={1}
            />
            <FocusSlider
              id="team-focus-x"
              label="Move left or right"
              value={focusX}
              onChange={setFocusX}
              min={0}
              max={100}
              step={1}
            />
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="team-linkedin">LinkedIn link</Label>
          <Input
            id="team-linkedin"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://www.linkedin.com/in/…"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="team-email">Public email</Label>
          <Input
            id="team-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-1.5 sm:max-w-40">
        <Label htmlFor="team-order">Order</Label>
        <Input
          id="team-order"
          type="number"
          min={0}
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        />
        <span className="text-muted-foreground text-xs">
          Lower numbers come first.
        </span>
      </div>

      <div className="grid gap-2">
        <div className="flex items-center gap-2">
          <Switch
            id="team-on-home"
            checked={onHome}
            onCheckedChange={setOnHome}
          />
          <Label htmlFor="team-on-home">Show on the landing page</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="team-published"
            checked={published}
            onCheckedChange={setPublished}
          />
          <Label htmlFor="team-published">Show on the Managing Body page</Label>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-destructive m-0 text-sm">
          {error}
        </p>
      )}

      <div className="border-border flex items-center gap-3 border-t pt-4">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {busy ? "Saving…" : id ? "Save changes" : "Add person"}
        </Button>
        {id && (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={busy}
            onClick={onDelete}
          >
            Remove
          </Button>
        )}
      </div>
    </form>
  );
}
