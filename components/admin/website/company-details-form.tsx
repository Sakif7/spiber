"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import {
  EditorForm,
  FormField,
  FormGrid,
  FormSection,
  SaveBar,
} from "@/components/admin/ui/form-shell";
import {
  LocalizedInput,
  type LocalizedValue,
} from "@/components/admin/ui/localized-input";
import { useUnsavedGuard } from "@/components/admin/ui/unsaved-changes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Office } from "@/lib/contact";
import { formatApiError } from "@/lib/http/form-error";
import type { CompanyDetails } from "@/lib/site-content/company";

const SOCIAL_NETWORKS = [
  { key: "facebook", label: "Facebook" },
  { key: "x", label: "X" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "instagram", label: "Instagram" },
];

/** A new office starts empty except for what every office shares. */
function blankOffice(company: CompanyDetails, n: number): Office {
  const empty = { en: "", bn: "", ja: "" };
  return {
    id: `office-${n}`,
    shortName: empty,
    name: empty,
    address: empty,
    hours: company.offices[0]?.hours ?? empty,
    phone: company.phone,
    phoneHref: "",
    email: company.email,
    lat: 23.81,
    lng: 90.41,
    zoom: 14,
    mapsQuery: "",
    showMap: false,
  };
}

export function CompanyDetailsForm({ initial }: { initial: CompanyDetails }) {
  const router = useRouter();
  const [company, setCompany] = useState<CompanyDetails>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Against what was last saved, not the refreshed props: the server tidies what
  // it stores (trims, drops internal notes), which would read as unsaved forever.
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const dirty = JSON.stringify(company) !== saved;

  const patch = (p: Partial<CompanyDetails>) =>
    setCompany((c) => ({ ...c, ...p }));
  const patchOffice = (i: number, p: Partial<Office>) =>
    setCompany((c) => ({
      ...c,
      offices: c.offices.map((o, n) => (n === i ? { ...o, ...p } : o)),
    }));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/company/website/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(company),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(formatApiError(json, "Could not save the company details."));
        return;
      }
      setSaved(JSON.stringify(company));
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
    <EditorForm>
      <FormSection
        title="How to reach the company"
        description="Shown in the top bar, footer, contact page and calls to action."
      >
        <FormGrid>
          <FormField label="Phone" required>
            <Input
              value={company.phone}
              onChange={(e) => patch({ phone: e.target.value })}
            />
          </FormField>
          <FormField
            label="WhatsApp"
            hint="Where the chat window's WhatsApp button goes."
          >
            <Input
              value={company.whatsapp}
              onChange={(e) => patch({ whatsapp: e.target.value })}
            />
          </FormField>
          <FormField label="General email" required>
            <Input
              type="email"
              value={company.email}
              onChange={(e) => patch({ email: e.target.value })}
            />
          </FormField>
          <FormField label="Sales email" required>
            <Input
              type="email"
              value={company.salesEmail}
              onChange={(e) => patch({ salesEmail: e.target.value })}
            />
          </FormField>
          <FormField label="Tourism email" required>
            <Input
              type="email"
              value={company.tourismEmail}
              onChange={(e) => patch({ tourismEmail: e.target.value })}
            />
          </FormField>
        </FormGrid>
      </FormSection>

      <FormSection
        title="Social profiles"
        description="Leave one blank and its icon goes to the contact page."
      >
        <FormGrid>
          {SOCIAL_NETWORKS.map((n) => (
            <FormField key={n.key} label={n.label}>
              <Input
                value={company.socials[n.key] ?? ""}
                placeholder="https://"
                onChange={(e) =>
                  patch({
                    socials: { ...company.socials, [n.key]: e.target.value },
                  })
                }
              />
            </FormField>
          ))}
        </FormGrid>
      </FormSection>

      {company.offices.map((office, i) => (
        <FormSection
          key={office.id}
          title={office.name.en || `Office ${i + 1}`}
          action={
            company.offices.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive gap-1.5"
                onClick={() =>
                  patch({
                    offices: company.offices.filter((_, n) => n !== i),
                  })
                }
              >
                <Trash2 className="size-4" aria-hidden />
                Remove
              </Button>
            ) : undefined
          }
        >
          <FormGrid>
            <LocalizedInput
              label="Short name"
              required
              value={office.shortName as LocalizedValue}
              onChange={(v) =>
                patchOffice(i, { shortName: v as Office["shortName"] })
              }
            />
            <LocalizedInput
              label="Full name"
              required
              value={office.name as LocalizedValue}
              onChange={(v) => patchOffice(i, { name: v as Office["name"] })}
            />
            <LocalizedInput
              label="Address"
              required
              textarea
              value={office.address as LocalizedValue}
              onChange={(v) =>
                patchOffice(i, { address: v as Office["address"] })
              }
            />
            <LocalizedInput
              label="Opening hours"
              required
              value={office.hours as LocalizedValue}
              onChange={(v) => patchOffice(i, { hours: v as Office["hours"] })}
              hint="The top bar and the contact page word the hours their own way: change those under Text as well."
            />
            <FormField label="Phone" required>
              <Input
                value={office.phone}
                onChange={(e) => patchOffice(i, { phone: e.target.value })}
              />
            </FormField>
            <FormField label="Email" required>
              <Input
                type="email"
                value={office.email}
                onChange={(e) => patchOffice(i, { email: e.target.value })}
              />
            </FormField>
            <FormField
              label="Search words for directions"
              required
              hint="What Google Maps should search for."
            >
              <Input
                value={office.mapsQuery}
                onChange={(e) => patchOffice(i, { mapsQuery: e.target.value })}
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Latitude">
                <Input
                  type="number"
                  step="any"
                  value={office.lat}
                  onChange={(e) =>
                    patchOffice(i, { lat: Number(e.target.value) })
                  }
                />
              </FormField>
              <FormField label="Longitude">
                <Input
                  type="number"
                  step="any"
                  value={office.lng}
                  onChange={(e) =>
                    patchOffice(i, { lng: Number(e.target.value) })
                  }
                />
              </FormField>
            </div>
          </FormGrid>
          <div className="flex items-center gap-2">
            <Switch
              id={`office-map-${office.id}`}
              checked={office.showMap === true}
              onCheckedChange={(v) => patchOffice(i, { showMap: v })}
            />
            <Label htmlFor={`office-map-${office.id}`}>
              Show a map on the contact page
            </Label>
          </div>
        </FormSection>
      ))}

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit gap-1.5"
        onClick={() =>
          patch({
            offices: [
              ...company.offices,
              blankOffice(company, company.offices.length + 1),
            ],
          })
        }
      >
        <Plus className="size-4" aria-hidden />
        Add office
      </Button>

      <SaveBar
        saving={saving}
        onSave={save}
        saveLabel="Save company details"
        error={error}
        disabled={!dirty}
      />
    </EditorForm>
  );
}
