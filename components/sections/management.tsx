"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Arrow,
  Container,
  Reveal,
  Section,
  SectionTitle,
} from "@/components/ui";
import { TeamMarquee } from "@/components/sections/team-marquee";
import type { TeamMemberView } from "@/lib/team";

/**
 * Homepage "meet the team" — the directors drift through a marquee that fades
 * out on both sides (cards keep their size, no arrow carousel). Everyone else
 * on the managing body is on the `/company/team` page, whose `TeamGrid` shows
 * the whole list. Who counts is the "landing page" switch on each card in
 * Company › Website › Managing body.
 */
export function Management({ team }: { team: TeamMemberView[] }) {
  const t = useTranslations("home.management");
  if (team.length === 0) return null;

  return (
    <Section>
      <Container>
        <div
          className="equal-2col"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 64,
            alignItems: "end",
            marginBottom: 48,
          }}
        >
          <SectionTitle
            eyebrow={t("eyebrow")}
            title={t("title")}
            lede={t("lede")}
          />
          <Reveal delay={200} style={{ alignSelf: "end" }}>
            <Link
              href={t("viewFullTeamHref")}
              style={{
                alignSelf: "end",
                justifySelf: "end",
                fontSize: 14,
                fontWeight: 500,
                color: "var(--color-brand-deep)",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                cursor: "pointer",
              }}
            >
              {t("viewFullTeam")} <Arrow />
            </Link>
          </Reveal>
        </div>

        <Reveal>
          <TeamMarquee team={team} />
        </Reveal>
      </Container>
    </Section>
  );
}
