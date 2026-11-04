"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { LocalizedInput } from "@/components/admin/ui/localized-input";
import { SingleImageField } from "@/components/admin/upload-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";
import type { TeamPerson } from "@/lib/schemas/team";
import { DEFAULT_PHOTO_FOCUS } from "@/lib/team";
import {
  WEBSITE_API,
  useDraftSave,
  useEditor,
  useLoad,
} from "./editor-context";
import { FieldError } from "./fields";

const API = `${WEBSITE_API}/team`;

function blankPerson(): TeamPerson {
  return {
    id: `person-${Math.random().toString(36).slice(2, 9)}`,
    name: "",
    role: { en: "", bn: "", ja: "" },
    bio: { en: "", bn: "", ja: "" },
    photo: "",
    focusX: DEFAULT_PHOTO_FOCUS.x,
    focusY: DEFAULT_PHOTO_FOCUS.y,
    zoom: DEFAULT_PHOTO_FOCUS.zoom,
    onHome: false,
    visible: true,
    linkedinUrl: "",
    email: "",
  };
}

/** The managing body, opened on the person who was clicked. */
export function TeamEditor({ focusId }: { focusId?: string }) {
  const { revision } = useEditor();
  const { data, error } = useLoad<{ people: TeamPerson[] }>(API);
  if (error) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {error}
      </p>
    );
  }
  if (!data) {
    return <Loader2 className="text-muted-foreground size-5 animate-spin" />;
  }
  return (
    <TeamForm
      key={`${revision}-${focusId ?? ""}`}
      initial={data.people}
      focusId={focusId}
    />
  );
}

function TeamForm({
  initial,
  focusId,
}: {
  initial: TeamPerson[];
  focusId?: string;
}) {
  const { locale } = useEditor();
  const { save, error } = useDraftSave(API);
  const [people, setPeople] = useState(initial);
  const [open, setOpen] = useState<string | null>(focusId ?? null);

  function commit(next: TeamPerson[]) {
    setPeople(next);
    save({ people: next });
  }
  const patch = (id: string, change: Partial<TeamPerson>) =>
    commit(people.map((p) => (p.id === id ? { ...p, ...change } : p)));

  function move(at: number, to: number) {
    const next = [...people];
    const [row] = next.splice(at, 1);
    next.splice(to, 0, row);
    commit(next);
  }

  return (
    <div className="grid gap-2">
      <h3 className="text-sm font-semibold">Managing body</h3>
      {people.map((p, i) => {
        const isOpen = open === p.id;
        return (
          <div
            key={p.id}
            className={cn(
              "border-border rounded-md border",
              isOpen && "bg-card",
            )}
          >
            <div className="flex items-center gap-1 p-1.5">
              <button
                type="button"
                aria-expanded={isOpen}
                className="hover:bg-accent flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-left text-sm"
                onClick={() => setOpen(isOpen ? null : p.id)}
              >
                <ChevronRight
                  className={cn(
                    "size-4 shrink-0 transition-transform",
                    isOpen && "rotate-90",
                  )}
                  aria-hidden
                />
                <span className={cn("truncate", !p.visible && "line-through")}>
                  {p.name || "New person"}
                </span>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Move ${p.name || "this person"} up`}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Move ${p.name || "this person"} down`}
                disabled={i === people.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${p.name || "this person"}`}
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  if (
                    window.confirm(
                      `Remove ${p.name || "this person"} from the website?`,
                    )
                  ) {
                    commit(people.filter((row) => row.id !== p.id));
                  }
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
            {isOpen && (
              <div className="grid gap-4 px-3 pt-1 pb-3">
                <div className="grid gap-1.5">
                  <Label htmlFor={`name-${p.id}`}>Full name</Label>
                  <Input
                    id={`name-${p.id}`}
                    value={p.name}
                    onChange={(e) => patch(p.id, { name: e.target.value })}
                  />
                </div>
                <LocalizedInput
                  stacked
                  label="Title"
                  required
                  value={p.role}
                  highlightLocale={locale}
                  onChange={(role) =>
                    patch(p.id, {
                      role: {
                        en: role.en ?? "",
                        bn: role.bn ?? "",
                        ja: role.ja ?? "",
                      },
                    })
                  }
                />
                <LocalizedInput
                  stacked
                  label="Short bio"
                  textarea
                  value={p.bio}
                  highlightLocale={locale}
                  hint="Shown when a visitor points at the card. Leave blank to show none."
                  onChange={(bio) =>
                    patch(p.id, {
                      bio: {
                        en: bio.en ?? "",
                        bn: bio.bn ?? "",
                        ja: bio.ja ?? "",
                      },
                    })
                  }
                />
                <div className="grid gap-1.5">
                  <Label>Photo</Label>
                  <SingleImageField
                    value={p.photo}
                    onChange={(photo) => patch(p.id, { photo })}
                  />
                </div>
                {p.photo && (
                  <div className="grid grid-cols-[110px_1fr] gap-3">
                    {/* Same proportions as the card on the website. */}
                    <div className="border-border relative aspect-[232/280] w-[110px] overflow-hidden rounded-lg border">
                      <Image
                        src={p.photo}
                        alt=""
                        fill
                        sizes="110px"
                        style={{
                          objectFit: "cover",
                          objectPosition: `${p.focusX}% ${p.focusY}%`,
                          transform:
                            p.zoom > 1 ? `scale(${p.zoom})` : undefined,
                          transformOrigin: `${p.focusX}% ${p.focusY}%`,
                        }}
                      />
                    </div>
                    <div className="grid content-start gap-2">
                      <Slider
                        id={`zoom-${p.id}`}
                        label="Zoom in"
                        value={p.zoom}
                        min={1}
                        max={3}
                        step={0.05}
                        onChange={(zoom) => patch(p.id, { zoom })}
                      />
                      <Slider
                        id={`y-${p.id}`}
                        label="Move up or down"
                        value={p.focusY}
                        min={0}
                        max={100}
                        step={1}
                        onChange={(focusY) => patch(p.id, { focusY })}
                      />
                      <Slider
                        id={`x-${p.id}`}
                        label="Move left or right"
                        value={p.focusX}
                        min={0}
                        max={100}
                        step={1}
                        onChange={(focusX) => patch(p.id, { focusX })}
                      />
                    </div>
                  </div>
                )}
                <div className="grid gap-1.5">
                  <Label htmlFor={`linkedin-${p.id}`}>LinkedIn link</Label>
                  <Input
                    id={`linkedin-${p.id}`}
                    value={p.linkedinUrl}
                    placeholder="https://www.linkedin.com/in/…"
                    onChange={(e) =>
                      patch(p.id, { linkedinUrl: e.target.value })
                    }
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor={`email-${p.id}`}>Public email</Label>
                  <Input
                    id={`email-${p.id}`}
                    type="email"
                    value={p.email}
                    onChange={(e) => patch(p.id, { email: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`home-${p.id}`}
                      checked={p.onHome}
                      onCheckedChange={(onHome) => patch(p.id, { onHome })}
                    />
                    <Label htmlFor={`home-${p.id}`}>
                      Show on the home page
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id={`visible-${p.id}`}
                      checked={p.visible}
                      onCheckedChange={(visible) => patch(p.id, { visible })}
                    />
                    <Label htmlFor={`visible-${p.id}`}>
                      Show on the Managing Body page
                    </Label>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <FieldError message={error} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit gap-1.5"
        onClick={() => {
          const person = blankPerson();
          setPeople([...people, person]);
          setOpen(person.id);
        }}
      >
        <Plus className="size-4" aria-hidden />
        Add person
      </Button>
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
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
