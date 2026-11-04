"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, GraduationCap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  Arrow,
  Container,
  DotPattern,
  Eyebrow,
  Placeholder,
  Section,
  SectionTitle,
} from "@/components/ui";

type Tab = {
  name: string;
  duration: string;
  seats: string;
  placeholder: string;
  bullets: string[];
  heading: string;
};

/**
 * The homepage's training section. The programmes are a list in the message
 * catalogue, and it is empty because none are running yet: the section says so
 * rather than advertising seats and accreditation the company does not have.
 * Add entries to `home.skillDevelopment.tabs` and the tabbed card returns.
 */
export function SkillDevelopment() {
  const t = useTranslations("home.skillDevelopment");
  const TABS = t.raw("tabs") as Tab[];

  return (
    <Section>
      <Container>
        <div style={{ marginBottom: 56 }}>
          <SectionTitle
            eyebrow={t("eyebrow")}
            title={t("title")}
            lede={t("lede")}
          />
        </div>

        {TABS.length > 0 ? <ProgrammeTabs tabs={TABS} /> : <NoProgrammesYet />}
      </Container>
    </Section>
  );
}

const SKILL_EMPTY_CSS = `
@keyframes skillEmptyRing { to { transform: rotate(360deg); } }
.skill-empty-ring { animation: skillEmptyRing 90s linear infinite; }
.skill-empty-ring.reverse { animation-direction: reverse; animation-duration: 70s; }
@media (prefers-reduced-motion: reduce) {
  .skill-empty-ring { animation: none; }
}
`;

/** The same card as the programme tabs, holding what is true today. */
function NoProgrammesYet() {
  const t = useTranslations("home.skillDevelopment");
  const points = t.raw("emptyPoints") as string[];

  return (
    <div
      className="equal-2col"
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--r-2xl)",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "1.1fr 1fr",
      }}
    >
      <style>{SKILL_EMPTY_CSS}</style>
      <div
        style={{
          padding: 40,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "var(--color-surface-2)",
              color: "var(--color-text)",
              borderRadius: 999,
              padding: "10px 18px",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <span
              aria-hidden
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                background: "var(--color-secondary)",
              }}
            />
            {t("emptyStatus")}
          </span>
        </div>

        <div>
          <Eyebrow>{t("programmeLabel")}</Eyebrow>
          <h3
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 600,
              fontSize: 32,
              letterSpacing: "-.015em",
              lineHeight: 1.1,
              color: "var(--color-text-strong)",
              margin: "12px 0 0",
              maxWidth: "20ch",
            }}
          >
            {t("emptyHeading")}
          </h3>
        </div>

        <p
          style={{
            margin: 0,
            fontSize: 14,
            lineHeight: 1.55,
            color: "var(--color-text-muted)",
            maxWidth: "46ch",
          }}
        >
          {t("emptyNote")}
        </p>

        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          {points.map((b, i) => (
            <li
              key={i}
              style={{
                display: "flex",
                gap: 12,
                fontSize: 14,
                lineHeight: 1.55,
                color: "var(--color-text)",
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  marginTop: 8,
                  width: 6,
                  height: 6,
                  borderRadius: 999,
                  background: "var(--color-secondary)",
                }}
              />
              {b}
            </li>
          ))}
        </ul>

        <div
          style={{ display: "flex", gap: 12, marginTop: 8, flexWrap: "wrap" }}
        >
          <Link
            href={t("emptyPrimaryCtaHref")}
            style={{
              background: "var(--color-brand)",
              color: "white",
              border: "none",
              borderRadius: 999,
              padding: "12px 22px",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
              boxShadow: "var(--shadow-brand)",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {t("emptyPrimaryCta")} <Arrow />
          </Link>
          <Link
            href={t("emptySecondaryCtaHref")}
            style={{
              background: "transparent",
              color: "var(--color-text-strong)",
              border: "1px solid var(--color-border)",
              borderRadius: 999,
              padding: "12px 22px",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {t("emptySecondaryCta")}
          </Link>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          minHeight: "clamp(320px, 38vw, 480px)",
          overflow: "hidden",
          background:
            "linear-gradient(135deg, var(--teal-100), var(--teal-200))",
        }}
      >
        <DotPattern
          fade="radial"
          style={{ position: "absolute", inset: 0, opacity: 0.55 }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            paddingBottom: 72,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 280,
              height: 280,
              display: "grid",
              placeItems: "center",
            }}
          >
            <span
              className="skill-empty-ring"
              style={{
                position: "absolute",
                inset: 0,
                borderRadius: 999,
                border:
                  "1.5px dashed color-mix(in srgb, var(--brand-teal) 34%, transparent)",
              }}
            />
            <span
              className="skill-empty-ring reverse"
              style={{
                position: "absolute",
                inset: 44,
                borderRadius: 999,
                border:
                  "1.5px dashed color-mix(in srgb, var(--brand-teal) 48%, transparent)",
              }}
            />
            <span
              style={{
                width: 96,
                height: 96,
                borderRadius: 999,
                display: "grid",
                placeItems: "center",
                background: "rgba(255,255,255,.86)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255,255,255,.6)",
                boxShadow:
                  "0 18px 40px -18px color-mix(in srgb, var(--brand-teal) 55%, transparent)",
                color: "var(--color-brand-deep)",
              }}
            >
              <GraduationCap size={38} strokeWidth={1.5} />
            </span>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 24,
            left: 24,
            right: 24,
            background: "rgba(255,255,255,.86)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,.6)",
            borderRadius: "var(--r-lg)",
            padding: 18,
            display: "grid",
            gridTemplateColumns: "1fr auto",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                color: "var(--color-brand-deep)",
                letterSpacing: ".14em",
              }}
            >
              {t("emptyIntakeLabel")}
            </div>
            <div
              style={{
                fontWeight: 600,
                fontSize: 14,
                color: "var(--color-text-strong)",
                marginTop: 4,
              }}
            >
              {t("emptyIntakeNote")}
            </div>
          </div>
          <CalendarClock
            size={20}
            strokeWidth={1.75}
            aria-hidden
            color="var(--color-text-strong)"
          />
        </div>
      </div>
    </div>
  );
}

function ProgrammeTabs({ tabs: TABS }: { tabs: Tab[] }) {
  const t = useTranslations("home.skillDevelopment");
  const [tab, setTab] = useState(0);
  // The list can get shorter while this is on screen, in the editor's preview.
  const active = TABS[tab] ?? TABS[0];
  const accreditedBy = t("accreditedByName");

  return (
    <div
      className="equal-2col"
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "var(--r-2xl)",
        overflow: "hidden",
        display: "grid",
        gridTemplateColumns: "1.1fr 1fr",
      }}
    >
      <div
        style={{
          padding: 40,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {TABS.map((t, i) => (
            <button
              key={i}
              onClick={() => setTab(i)}
              style={{
                background:
                  i === tab ? "var(--color-brand)" : "var(--color-surface-2)",
                color: i === tab ? "white" : "var(--color-text)",
                border: "none",
                borderRadius: 999,
                padding: "10px 18px",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: i === tab ? "var(--shadow-brand)" : "none",
                transition: "all 280ms cubic-bezier(.16,1,.3,1)",
              }}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div
          key={tab}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            animation: "fadeIn 400ms cubic-bezier(.16,1,.3,1)",
          }}
        >
          <div>
            <Eyebrow>
              {t("programmeLabel")} · {active.name.toUpperCase()}
            </Eyebrow>
            <h3
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 600,
                fontSize: 32,
                letterSpacing: "-.015em",
                lineHeight: 1.1,
                color: "var(--color-text-strong)",
                margin: "12px 0 0",
                maxWidth: "20ch",
              }}
            >
              {active.heading}
            </h3>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "auto 1fr auto 1fr",
              gap: 12,
              fontSize: 13,
              alignItems: "baseline",
            }}
          >
            <div
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--color-text-muted)",
              }}
            >
              {t("durationLabel")}
            </div>
            <div style={{ fontWeight: 500, color: "var(--color-text-strong)" }}>
              {active.duration}
            </div>
            <div
              style={{
                fontFamily: "var(--font-mono)",
                color: "var(--color-text-muted)",
              }}
            >
              {t("cohortLabel")}
            </div>
            <div style={{ fontWeight: 500, color: "var(--color-text-strong)" }}>
              {active.seats}
            </div>
          </div>

          <ul
            style={{
              margin: 0,
              padding: 0,
              listStyle: "none",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            {active.bullets.map((b, i) => (
              <li
                key={i}
                style={{
                  display: "flex",
                  gap: 12,
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--color-text)",
                }}
              >
                <span
                  style={{
                    flexShrink: 0,
                    marginTop: 8,
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: "var(--color-secondary)",
                  }}
                />
                {b}
              </li>
            ))}
          </ul>

          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <Link
              href={t("applyCtaHref")}
              style={{
                background: "var(--color-brand)",
                color: "white",
                border: "none",
                borderRadius: 999,
                padding: "12px 22px",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
                boxShadow: "var(--shadow-brand)",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              {t("applyCta")} <Arrow />
            </Link>
            <Link
              href={t("curriculumCtaHref")}
              style={{
                background: "transparent",
                color: "var(--color-text-strong)",
                border: "1px solid var(--color-border)",
                borderRadius: 999,
                padding: "12px 22px",
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {t("curriculumCta")}
            </Link>
          </div>
        </div>
      </div>

      <div
        style={{ position: "relative", minHeight: 520, overflow: "hidden" }}
        key={"img" + tab}
      >
        <Placeholder
          label={active.placeholder}
          tone="teal"
          style={{
            width: "100%",
            height: "100%",
            animation: "fadeZoom 700ms cubic-bezier(.16,1,.3,1)",
          }}
        />
        {accreditedBy && (
          <div
            style={{
              position: "absolute",
              bottom: 24,
              left: 24,
              right: 24,
              background: "rgba(255,255,255,.86)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,.6)",
              borderRadius: "var(--r-lg)",
              padding: 18,
              display: "grid",
              gridTemplateColumns: "1fr auto",
              alignItems: "center",
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 10,
                  color: "var(--color-brand-deep)",
                  letterSpacing: ".14em",
                }}
              >
                {t("accreditedByLabel")}
              </div>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  color: "var(--color-text-strong)",
                  marginTop: 4,
                }}
              >
                {accreditedBy}
              </div>
            </div>
            <Arrow size={20} />
          </div>
        )}
      </div>
    </div>
  );
}
