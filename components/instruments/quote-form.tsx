"use client";

import { useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { CtaButton } from "@/components/ui/cta-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProposalLines } from "@/components/shop/proposal-lines";
import { useQuoteList } from "@/components/shop/use-quote-list";
import { DISTRICT_OPTIONS } from "@/lib/bd/districts";
import { stripMarks } from "@/lib/site-content/marks";

type InitialContact = {
  name?: string;
  email?: string;
  organization?: string;
  phone?: string;
  designation?: string;
  department?: string;
  address?: string;
  areaId?: string;
  city?: string;
};

/**
 * Asking for a proposal. Everything marked required is what the sales team needs
 * to make this a lead: the hospital, a person, a phone number and where it goes.
 */
export function QuoteForm({
  initialContact,
}: {
  initialContact?: InitialContact;
}) {
  const t = useTranslations("quotation");
  const locale = useLocale();
  const qc = useQueryClient();
  const { list } = useQuoteList();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [ref, setRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const items = list?.items ?? [];

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (items.length === 0) return;
    const fd = new FormData(e.currentTarget);
    const text = (name: string) => {
      const v = fd.get(name);
      return typeof v === "string" && v.trim() ? v.trim() : undefined;
    };
    setBusy(true);
    setError(null);
    const res = await fetch("/api/instruments/quotation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contact: {
          name: text("name"),
          email: text("email"),
          organization: text("organization"),
          phone: text("phone"),
          designation: text("designation"),
          department: text("department"),
        },
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId ?? undefined,
          quantity: i.qty,
        })),
        deliveryLocation: {
          address: text("address"),
          areaId: text("areaId"),
          city: text("city"),
        },
        timeline: text("timeline"),
        notes: text("notes"),
        locale,
      }),
    });
    const json = await res.json().catch(() => null);
    setBusy(false);
    if (res.ok && json?.ok) {
      setRef(json.data.quotationNumber);
      setDone(true);
      qc.setQueryData(["quote-list"], { items: [], count: 0 });
    } else {
      setError(t("error"));
    }
  }

  if (done) {
    return (
      <div style={panel}>
        <h2
          style={{
            color: "var(--color-text-strong)",
            fontSize: "var(--fs-h4)",
          }}
        >
          {t("successTitle")}
        </h2>
        <p style={{ color: "var(--color-text-muted)", maxWidth: "52ch" }}>
          {t("successNote")}
        </p>
        {ref && (
          <p style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: "var(--color-text-muted)" }}>
              {t("reference")}:
            </span>
            <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>
              {ref}
            </span>
          </p>
        )}
        <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
          <CtaButton href="/account/quotations" variant="secondary">
            {t("viewMyQuotations")}
          </CtaButton>
          <CtaButton href={t("continueBrowsingHref")}>
            {t("continueBrowsing")}
          </CtaButton>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div style={panel}>
        <p
          style={{
            fontSize: "var(--fs-body-lg)",
            color: "var(--color-text-strong)",
          }}
        >
          {t("emptyTitle")}
        </p>
        <p style={{ color: "var(--color-text-muted)", maxWidth: "48ch" }}>
          {t("emptyNote")}
        </p>
        <CtaButton href={t("browseCatalogHref")}>
          {t("browseCatalog")}
        </CtaButton>
      </div>
    );
  }

  // Each language in its own alphabetical order; what is sent is still the id.
  const districts = DISTRICT_OPTIONS.map((d) => ({
    value: d.value,
    label: t.has(`districts.${d.value}`) ? t(`districts.${d.value}`) : d.label,
  })).sort((a, b) =>
    stripMarks(a.label).localeCompare(stripMarks(b.label), locale),
  );

  return (
    <div
      style={{
        display: "grid",
        gap: "var(--s-8)",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
        alignItems: "start",
      }}
      className="equal-2col"
    >
      {/* Items */}
      <div style={{ display: "grid", gap: "var(--s-3)" }}>
        <h2 style={sectionTitle}>{t("itemsTitle")}</h2>
        <ProposalLines />
      </div>

      {/* Form */}
      <form onSubmit={submit} style={{ ...panel, gap: "var(--s-4)" }}>
        <h2 style={sectionTitle}>{t("detailsTitle")}</h2>
        <Field label={t("organization")} htmlFor="quote-organization">
          <Input
            id="quote-organization"
            name="organization"
            required
            maxLength={160}
            defaultValue={initialContact?.organization ?? ""}
          />
        </Field>
        <div style={twoCol}>
          <Field label={t("name")} htmlFor="quote-name">
            <Input
              id="quote-name"
              name="name"
              required
              maxLength={120}
              defaultValue={initialContact?.name ?? ""}
            />
          </Field>
          <Field label={t("phone")} htmlFor="quote-phone">
            <Input
              id="quote-phone"
              name="phone"
              type="tel"
              required
              minLength={6}
              maxLength={40}
              defaultValue={initialContact?.phone ?? ""}
            />
          </Field>
        </div>
        <Field label={t("email")} htmlFor="quote-email">
          <Input
            id="quote-email"
            name="email"
            type="email"
            required
            defaultValue={initialContact?.email ?? ""}
          />
        </Field>
        <div style={twoCol}>
          <Field label={t("designation")} htmlFor="quote-designation">
            <Input
              id="quote-designation"
              name="designation"
              maxLength={120}
              placeholder={t("designationPlaceholder")}
              defaultValue={initialContact?.designation ?? ""}
            />
          </Field>
          <Field label={t("department")} htmlFor="quote-department">
            <Input
              id="quote-department"
              name="department"
              maxLength={160}
              defaultValue={initialContact?.department ?? ""}
            />
          </Field>
        </div>
        <Field label={t("address")} htmlFor="quote-address">
          <Input
            id="quote-address"
            name="address"
            required
            maxLength={400}
            defaultValue={initialContact?.address ?? ""}
          />
        </Field>
        <div style={twoCol}>
          <Field label={t("district")} htmlFor="quote-district">
            <select
              id="quote-district"
              name="areaId"
              required
              defaultValue={initialContact?.areaId ?? ""}
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:ring-[3px] md:text-sm"
            >
              <option value="" disabled>
                {t("districtPlaceholder")}
              </option>
              {districts.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("city")} htmlFor="quote-city">
            <Input
              id="quote-city"
              name="city"
              maxLength={100}
              defaultValue={initialContact?.city ?? ""}
            />
          </Field>
        </div>
        <Field label={t("timeline")} htmlFor="quote-timeline">
          <Input
            id="quote-timeline"
            name="timeline"
            maxLength={120}
            placeholder={t("timelinePlaceholder")}
          />
        </Field>
        <Field label={t("notes")} htmlFor="quote-notes">
          <textarea
            id="quote-notes"
            name="notes"
            rows={4}
            maxLength={5000}
            style={{ ...fieldStyle, resize: "vertical" }}
          />
        </Field>
        {error && (
          <span
            role="alert"
            style={{ color: "var(--color-error)", fontSize: "var(--fs-sm)" }}
          >
            {error}
          </span>
        )}
        <CtaButton type="submit" style={{ opacity: busy ? 0.7 : 1 }}>
          {busy ? t("submitting") : t("submitRequest")}
        </CtaButton>
      </form>
    </div>
  );
}

const panel: CSSProperties = {
  border: "1px solid var(--color-border)",
  borderRadius: "var(--r-lg)",
  background: "var(--color-surface)",
  padding: "var(--s-6)",
  display: "grid",
  gap: "var(--s-4)",
};

const sectionTitle: CSSProperties = {
  fontSize: "var(--fs-h6)",
  color: "var(--color-text-strong)",
  fontWeight: 700,
};

const twoCol: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
  gap: "var(--s-4)",
};

const fieldStyle: CSSProperties = {
  font: "inherit",
  padding: "8px 10px",
  border: "1px solid var(--color-border-field)",
  borderRadius: "var(--r-sm)",
  background: "var(--color-surface)",
  width: "100%",
};

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  /** Id of the control below, so the label actually labels it. */
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}
