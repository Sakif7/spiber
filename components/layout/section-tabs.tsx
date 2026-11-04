"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/cn";
import { menuHref } from "@/lib/site-content/menus";

export type SectionTab = {
  label: string;
  href: string;
  /** Extra path prefixes that also mark this tab active (e.g. detail routes). */
  match?: string[];
};

/** A tab whose address is the start of another's is only active on itself. */
function isActive(path: string, tab: SectionTab, tabs: SectionTab[]) {
  if (tab.href === "#") return false;
  const isSectionRoot = tabs.some((other) =>
    other.href.startsWith(`${tab.href}/`),
  );
  if (isSectionRoot) return path === tab.href;
  const prefixes = [tab.href, ...(tab.match ?? [])];
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

/**
 * Interior-page sub-navigation: a horizontal strip of sibling-page links with
 * the current page highlighted, so users always know where they are within a
 * section. `usePathname()` (locale-stripped) drives the active state. With no
 * tabs left, there is no strip.
 */
export function SectionTabs({
  items,
  tone = "teal",
  ariaLabel,
}: {
  items: SectionTab[];
  tone?: "teal" | "orange";
  ariaLabel: string;
}) {
  const path = usePathname();
  const accent =
    tone === "orange" ? "var(--color-secondary)" : "var(--brand-teal)";
  const accentText =
    tone === "orange" ? "var(--color-secondary)" : "var(--color-brand-deep)";

  if (items.length === 0) return null;

  return (
    <nav
      className="section-tabs"
      aria-label={ariaLabel}
      style={
        {
          "--tab-accent": accent,
          "--tab-accent-text": accentText,
        } as CSSProperties
      }
    >
      <Container>
        <ul className="section-tabs-row">
          {items.map((tab, i) => {
            const active = isActive(path, tab, items);
            return (
              <li key={i}>
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn("section-tab", active && "is-active")}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </nav>
  );
}

/** A tab as the catalogue holds it (`sectionTabs.*`). `key` is for code only. */
type TabEntry = { key: string; label: string; href: string };

/** Sub-nav for the Company section interior pages. */
export function CompanyTabs() {
  const t = useTranslations("sectionTabs");
  const items: SectionTab[] = (t.raw("company") as TabEntry[]).map((tab) => ({
    label: tab.label,
    href: menuHref(tab.href),
  }));
  return <SectionTabs items={items} tone="teal" ariaLabel={t("companyAria")} />;
}

/** The singular address of a tab's detail pages, which belong to that tab. */
const TOURISM_DETAIL_ROUTES: Record<string, string> = {
  destinations: "/tourism/destination",
  hospitals: "/tourism/hospital",
  doctors: "/tourism/doctor",
  packages: "/tourism/package",
};

/** Sub-nav for the Medical Tourism section interior pages. */
export function TourismTabs() {
  const t = useTranslations("sectionTabs");
  const items: SectionTab[] = (t.raw("tourism") as TabEntry[]).map((tab) => {
    const detail = TOURISM_DETAIL_ROUTES[tab.key];
    return {
      label: tab.label,
      href: menuHref(tab.href),
      match: detail ? [detail] : undefined,
    };
  });
  return (
    <SectionTabs items={items} tone="orange" ariaLabel={t("tourismAria")} />
  );
}
