"use client";

import { useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { CtaButton } from "@/components/ui/cta-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fieldStyle: CSSProperties = {
  font: "inherit",
  padding: "8px 10px",
  border: "1px solid var(--color-border-field)",
  borderRadius: "var(--r-sm)",
  background: "var(--color-surface)",
  width: "100%",
  resize: "vertical",
};

/**
 * What a customer can do with a proposal. Accepting only tells the team: the
 * invoice is raised by a person, so nothing here takes money or commits stock.
 */
export function ProposalAnswer({
  token,
  canAccept,
  canAskChanges,
  contactName,
}: {
  token: string;
  canAccept: boolean;
  canAskChanges: boolean;
  contactName: string;
}) {
  const t = useTranslations("quotation.proposal");
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "changes">("idle");
  const [name, setName] = useState(contactName);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!canAccept && !canAskChanges) return null;

  async function send(action: "accept" | "changes") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/proposals/${token}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          name,
          ...(action === "changes" ? { note } : {}),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(
          json?.error?.code === "expired" ? t("expiredError") : t("sendError"),
        );
        return;
      }
      setMode("idle");
      router.refresh();
    } catch {
      setError(t("sendError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: "var(--r-lg)",
        background: "var(--color-surface)",
        padding: "var(--s-6)",
        display: "grid",
        gap: "var(--s-4)",
      }}
    >
      <div style={{ display: "grid", gap: 6, maxWidth: 360 }}>
        <Label htmlFor="proposal-name">{t("yourName")}</Label>
        <Input
          id="proposal-name"
          value={name}
          maxLength={120}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {mode === "changes" && (
        <div style={{ display: "grid", gap: 6 }}>
          <Label htmlFor="proposal-note">{t("changesLabel")}</Label>
          <textarea
            id="proposal-note"
            rows={4}
            maxLength={2000}
            value={note}
            placeholder={t("changesPlaceholder")}
            onChange={(e) => setNote(e.target.value)}
            style={fieldStyle}
          />
        </div>
      )}

      {error && (
        <p role="alert" style={{ margin: 0, color: "var(--color-error)" }}>
          {error}
        </p>
      )}

      <div style={{ display: "flex", gap: "var(--s-3)", flexWrap: "wrap" }}>
        {mode === "changes" ? (
          <>
            <CtaButton
              style={{ opacity: busy || !note.trim() ? 0.6 : 1 }}
              onClick={() => !busy && note.trim() && send("changes")}
            >
              {busy ? t("sending") : t("sendChanges")}
            </CtaButton>
            <CtaButton variant="secondary" onClick={() => setMode("idle")}>
              {t("back")}
            </CtaButton>
          </>
        ) : (
          <>
            {canAccept && (
              <CtaButton
                style={{ opacity: busy ? 0.6 : 1 }}
                onClick={() => !busy && send("accept")}
              >
                {busy ? t("sending") : t("accept")}
              </CtaButton>
            )}
            {canAskChanges && (
              <CtaButton variant="secondary" onClick={() => setMode("changes")}>
                {t("askChanges")}
              </CtaButton>
            )}
          </>
        )}
      </div>

      {canAccept && mode === "idle" && (
        <p
          style={{
            margin: 0,
            fontSize: "var(--fs-caption)",
            color: "var(--color-text-muted)",
          }}
        >
          {t("acceptHint")}
        </p>
      )}
    </div>
  );
}
