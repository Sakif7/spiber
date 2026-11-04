"use client";

import { useTranslations } from "next-intl";

import { Container, Eyebrow, Reveal, Section } from "@/components/ui";
import {
  AnimatedTestimonials,
  type AnimatedTestimonial,
} from "@/components/ui/animated-testimonials";
import { useSiteImage } from "@/lib/site-content/use-site";

const PORTRAIT_SLOTS = ["home.testimonials.1", "home.testimonials.2"];

export function Testimonials({ items }: { items?: AnimatedTestimonial[] }) {
  const t = useTranslations("home.testimonials");
  const builtIn = t.raw("fallback") as Omit<AnimatedTestimonial, "src">[];
  const portraits = [
    useSiteImage("home.testimonials.1"),
    useSiteImage("home.testimonials.2"),
  ];
  // Admin-managed (DB) testimonials take over when present; otherwise fall back
  // to the built-in set so the homepage never empties.
  const data =
    items && items.length > 0
      ? items
      : builtIn.map((b, i) => ({
          ...b,
          src: portraits[i % portraits.length],
          slot: PORTRAIT_SLOTS[i % PORTRAIT_SLOTS.length],
        }));
  // Unless someone has removed the built-in ones too: nothing to say, no section.
  if (data.length === 0) return null;

  return (
    <Section style={{ background: "var(--color-surface-2)" }}>
      <Container>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            marginBottom: 56,
            textAlign: "center",
          }}
        >
          <Reveal>
            <Eyebrow>{t("eyebrow")}</Eyebrow>
          </Reveal>
          <Reveal delay={80}>
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--font-display)",
                fontWeight: 500,
                fontSize: "clamp(34px, 4.2vw, 56px)",
                lineHeight: 1.05,
                letterSpacing: "-.022em",
                color: "var(--color-text-strong)",
                maxWidth: "18ch",
              }}
            >
              {t("heading")}
            </h2>
          </Reveal>
          <Reveal delay={160}>
            <p
              style={{
                margin: 0,
                fontSize: 16,
                lineHeight: 1.6,
                color: "var(--color-text-muted)",
                maxWidth: "56ch",
              }}
            >
              {t("description")}
            </p>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <AnimatedTestimonials testimonials={data} autoplay />
        </Reveal>
      </Container>
    </Section>
  );
}
