"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { FormField, FormSection } from "@/components/admin/ui/form-shell";
import {
  LocalizedInput,
  type LocalizedValue,
} from "@/components/admin/ui/localized-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Office } from "@/lib/contact";
import type { CompanyDetails } from "@/lib/site-content/company";
import {
  WEBSITE_API,
  useDraftSave,
  useEditor,
  useLoad,
} from "./editor-context";
import { FieldError } from "./fields";

const API = `${WEBSITE_API}/company`;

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

/** Phones, emails, offices and social links shown across the website. */
export function CompanyEditor() {
  const { revision } = useEditor();
  const { data, error } = useLoad<CompanyDetails>(API);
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
  return <CompanyForm key={revision} initial={data} />;
}

function CompanyForm({ initial }: { initial: CompanyDetails }) {
  const { locale } = useEditor();
  const { save, error } = useDraftSave(API);
  const [company, setCompany] = useState<CompanyDetails>(initial);

  function commit(next: CompanyDetails) {
    setCompany(next);
    save(next);
  }
  const patch = (p: Partial<CompanyDetails>) => commit({ ...company, ...p });
  const patchOffice = (i: number, p: Partial<Office>) =>
    patch({
      offices: company.offices.map((o, n) => (n === i ? { ...o, ...p } : o)),
    });

  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground text-xs">
        Registration and bank details print on invoices and are not changed
        here.
      </p>
      <FieldError message={error} />
      <FormSection
        title="How to reach the company"
        description="Shown in the top bar, footer, contact page and calls to action."
      >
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
      </FormSection>

      <FormSection
        title="Social profiles"
        description="Leave one blank and its icon goes to the contact page."
      >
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
                onClick={() => {
                  if (window.confirm("Remove this office?")) {
                    patch({
                      offices: company.offices.filter((_, n) => n !== i),
                    });
                  }
                }}
              >
                <Trash2 className="size-4" aria-hidden />
                Remove
              </Button>
            ) : undefined
          }
        >
          <LocalizedInput
            stacked
            label="Short name"
            required
            highlightLocale={locale}
            value={office.shortName as LocalizedValue}
            onChange={(v) =>
              patchOffice(i, { shortName: v as Office["shortName"] })
            }
          />
          <LocalizedInput
            stacked
            label="Full name"
            required
            highlightLocale={locale}
            value={office.name as LocalizedValue}
            onChange={(v) => patchOffice(i, { name: v as Office["name"] })}
          />
          <LocalizedInput
            stacked
            label="Address"
            required
            textarea
            highlightLocale={locale}
            value={office.address as LocalizedValue}
            onChange={(v) =>
              patchOffice(i, { address: v as Office["address"] })
            }
          />
          <LocalizedInput
            stacked
            label="Opening hours"
            required
            highlightLocale={locale}
            value={office.hours as LocalizedValue}
            onChange={(v) => patchOffice(i, { hours: v as Office["hours"] })}
            hint="The top bar and the contact page word the hours their own way: change those by clicking them."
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
          setCompany({
            ...company,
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
    </div>
  );
}
