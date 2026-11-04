"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@/i18n/navigation";
import { CtaButton } from "@/components/ui/cta-button";
import type { SelfService } from "@/lib/services/order.service";

/**
 * Customer-side order actions: cancel (pending orders) or request a refund
 * (paid → delivered-within-window). Eligibility is computed server-side and
 * re-enforced by the API; this widget only renders the allowed action.
 */
export function OrderSelfService({
  orderNumber,
  selfService,
}: {
  orderNumber: string;
  selfService: SelfService;
}) {
  const t = useTranslations("account.selfService");
  const account = useTranslations("account");
  const router = useRouter();
  const [mode, setMode] = useState<"idle" | "confirm-cancel" | "refund-form">(
    "idle",
  );
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"cancelled" | "requested" | null>(null);

  async function doCancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/account/orders/${encodeURIComponent(orderNumber)}/cancel`,
        { method: "POST" },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(
          json?.error?.code === "not_allowed"
            ? t("cancelNotAllowed")
            : t("cancelFailed"),
        );
        setBusy(false);
        return;
      }
      setDone("cancelled");
      router.refresh();
    } catch {
      setError(account("networkError"));
      setBusy(false);
    }
  }

  async function doRefundRequest(e: React.FormEvent) {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError(t("reasonRequired"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/account/orders/${encodeURIComponent(orderNumber)}/refund-request`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason.trim() }),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError(
          json?.error?.code === "not_allowed"
            ? t("refundNotAllowed")
            : t("refundFailed"),
        );
        setBusy(false);
        return;
      }
      setDone("requested");
      router.refresh();
    } catch {
      setError(account("networkError"));
      setBusy(false);
    }
  }

  const policy = (chunks: React.ReactNode) => (
    <Link
      href={t("policyHref")}
      style={{ color: "var(--color-brand-deep)", fontWeight: 600 }}
    >
      {chunks}
    </Link>
  );

  if (done === "cancelled") {
    return (
      <p style={{ margin: 0, color: "var(--color-success)" }}>
        {t("cancelled")}
      </p>
    );
  }
  if (done === "requested" || selfService.refundRequestedAt) {
    return (
      <p style={{ margin: 0, color: "var(--color-text)" }}>
        {t.rich("refundRequested", {
          strong: (chunks) => (
            <strong style={{ color: "var(--color-brand-deep)" }}>
              {chunks}
            </strong>
          ),
          policy,
        })}
      </p>
    );
  }

  if (selfService.canCancel) {
    return (
      <div style={{ display: "grid", gap: "var(--s-3)" }}>
        <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
          {t.rich("canCancel", { policy })}
        </p>
        {mode === "confirm-cancel" ? (
          <div
            style={{
              display: "flex",
              gap: "var(--s-3)",
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{ color: "var(--color-text-strong)", fontWeight: 600 }}
            >
              {t("cancelConfirm")}
            </span>
            <CtaButton onClick={doCancel} variant="secondary">
              {busy ? t("cancelling") : t("cancelYes")}
            </CtaButton>
            <button
              type="button"
              onClick={() => setMode("idle")}
              style={{
                background: "none",
                border: "none",
                font: "inherit",
                cursor: "pointer",
                color: "var(--color-text-muted)",
              }}
            >
              {t("keepOrder")}
            </button>
          </div>
        ) : (
          <div>
            <CtaButton
              onClick={() => setMode("confirm-cancel")}
              variant="secondary"
            >
              {t("cancelOrder")}
            </CtaButton>
          </div>
        )}
        {error && (
          <p
            style={{
              margin: 0,
              color: "var(--color-error)",
              fontSize: "var(--fs-small)",
            }}
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  if (selfService.canRequestRefund) {
    return (
      <div style={{ display: "grid", gap: "var(--s-3)" }}>
        <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
          {t.rich("canRefund", { policy })}
        </p>
        {mode === "refund-form" ? (
          <form
            onSubmit={doRefundRequest}
            style={{ display: "grid", gap: "var(--s-3)" }}
          >
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder={t("reasonPlaceholder")}
              style={{
                font: "inherit",
                padding: "10px 12px",
                border: "1px solid var(--color-border-field)",
                borderRadius: "var(--r-sm)",
                background: "var(--color-surface)",
                width: "100%",
                resize: "vertical",
              }}
            />
            <div style={{ display: "flex", gap: "var(--s-3)" }}>
              <CtaButton type="submit" variant="secondary">
                {busy ? t("submitting") : t("submitRefund")}
              </CtaButton>
              <button
                type="button"
                onClick={() => setMode("idle")}
                style={{
                  background: "none",
                  border: "none",
                  font: "inherit",
                  cursor: "pointer",
                  color: "var(--color-text-muted)",
                }}
              >
                {t("neverMind")}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <CtaButton
              onClick={() => setMode("refund-form")}
              variant="secondary"
            >
              {t("requestRefund")}
            </CtaButton>
          </div>
        )}
        {error && (
          <p
            style={{
              margin: 0,
              color: "var(--color-error)",
              fontSize: "var(--fs-small)",
            }}
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  if (selfService.refundWindowClosed) {
    return (
      <p style={{ margin: 0, color: "var(--color-text-muted)" }}>
        {t.rich("windowClosed", { policy })}
      </p>
    );
  }

  return null;
}
