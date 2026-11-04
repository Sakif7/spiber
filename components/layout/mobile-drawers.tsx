"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/navigation";
import { MENU_RECORDS } from "@/lib/site-content/menus";
import type { RecordsLink } from "@/lib/site-content/pages/types";

type MegaItem = {
  key: string;
  title: string;
  href: string;
  links?: { label: string; href: string }[];
};
type NavSub = { id: string; slug: string; name: string };
type NavCat = { id: string; slug: string; name: string; children?: NavSub[] };
type Mini = { slug: string; name: string };
type MpCat = { slug: string; name: string };

/**
 * Mobile / touch navigation drawers — a tap-to-expand accordion (NO hover).
 * One section of a group open at a time; Marketplace / Products / Systems /
 * Services lazy-fetch their catalog data on first expand and cache it.
 * Subcategory depth is intentionally cut on mobile: category taps jump to the
 * listing page.
 *
 * `entries` are the neighbouring drawers of the main menu, in its order; a link
 * between two of them starts another group, so the mobile order matches desktop.
 */
export function MobileDrawers({
  entries,
  products,
  services,
  company,
  onNavigate,
}: {
  entries: { id: string; label: string }[];
  products: MegaItem[];
  services: MegaItem[];
  company: MegaItem[];
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
      {entries.map((entry) => (
        <Section
          key={entry.id}
          id={entry.id}
          label={entry.label}
          open={open === entry.id}
          onToggle={() => toggle(entry.id)}
        >
          {entry.id === "kart" && <MarketplacePanel onNavigate={onNavigate} />}
          {entry.id === "products" && (
            <ProductsPanel divisions={products} onNavigate={onNavigate} />
          )}
          {entry.id === "services" && (
            <ServicesPanel services={services} onNavigate={onNavigate} />
          )}
          {entry.id === "company" && (
            <CompanyPanel items={company} onNavigate={onNavigate} />
          )}
        </Section>
      ))}
    </div>
  );
}

/** The company pages are static links, so no lazy fetch. */
function CompanyPanel({
  items,
  onNavigate,
}: {
  items: MegaItem[];
  onNavigate: () => void;
}) {
  return (
    <div>
      {items.map((it) => (
        <MobileLink key={it.key} href={it.href} onNavigate={onNavigate} strong>
          {it.title}
        </MobileLink>
      ))}
    </div>
  );
}

function Section({
  id,
  label,
  open,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const panelId = `m-${id}`;
  return (
    <div
      style={{ width: "100%", borderTop: "1px solid var(--color-hairline)" }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          minHeight: 48,
          padding: "10px 4px",
          background: "none",
          border: "none",
          cursor: "pointer",
          fontFamily: "inherit",
          fontSize: 15,
          fontWeight: 600,
          color: "var(--color-text-strong)",
        }}
      >
        {label}
        <span
          className="nav-chevron"
          data-open={open}
          aria-hidden
          style={{ display: "inline-flex", color: "var(--color-text-muted)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 9l6 6 6-6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ paddingBottom: 8 }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileLink({
  href,
  onNavigate,
  children,
  strong,
  indent,
  deep,
  editAt,
}: {
  href: string;
  onNavigate: () => void;
  children: React.ReactNode;
  strong?: boolean;
  indent?: boolean;
  /** Second-level (subcategory) indent. */
  deep?: boolean;
  /** A row from the database: where the website editor says it is edited. */
  editAt?: RecordsLink;
}) {
  const padLeft = deep ? 28 : indent ? 16 : 8;
  return (
    <Link
      href={href}
      onClick={onNavigate}
      data-site-edit-href={editAt?.href}
      data-site-edit-label={editAt?.label}
      style={{
        display: "block",
        minHeight: deep ? 40 : 44,
        padding: `${deep ? 9 : 11}px 8px ${deep ? 9 : 11}px ${padLeft}px`,
        fontSize: strong ? 14.5 : deep ? 13.5 : 14,
        fontWeight: strong ? 600 : 400,
        color: strong ? "var(--color-text-strong)" : "var(--color-text-muted)",
        textDecoration: "none",
      }}
    >
      {children}
    </Link>
  );
}

function MarketplacePanel({ onNavigate }: { onNavigate: () => void }) {
  const locale = useLocale();
  const t = useTranslations("nav");
  const [cats, setCats] = useState<MpCat[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/catalog/marketplace?locale=${locale}`)
      .then((r) => r.json())
      .then((j) => alive && j?.ok && setCats(j.data.categories))
      .catch(() => alive && setCats([]));
    return () => {
      alive = false;
    };
  }, [locale]);
  return (
    <div>
      <MobileLink href={t("shopAllMobileHref")} onNavigate={onNavigate} strong>
        {t("shopAll")}
      </MobileLink>
      {cats === null && <Loading />}
      {cats?.map((c) => (
        <MobileLink
          key={c.slug}
          href={`/kart/category/${c.slug}`}
          onNavigate={onNavigate}
          indent
          editAt={MENU_RECORDS.kartCategories}
        >
          {c.name}
        </MobileLink>
      ))}
    </div>
  );
}

function ProductsPanel({
  divisions,
  onNavigate,
}: {
  divisions: MegaItem[];
  onNavigate: () => void;
}) {
  const locale = useLocale();
  const [cats, setCats] = useState<NavCat[] | null>(null);
  const [systems, setSystems] = useState<Mini[] | null>(null);
  const fetched = useRef(false);
  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;
    fetch(`/api/catalog/nav?locale=${locale}`)
      .then((r) => r.json())
      .then((j) => j?.ok && setCats(j.data.categories))
      .catch(() => setCats([]));
    fetch(`/api/catalog/systems?locale=${locale}`)
      .then((r) => r.json())
      .then((j) => setSystems(j?.ok ? j.data.products : []))
      .catch(() => setSystems([]));
  }, [locale]);

  // `key` says which card has rows from the database behind it.
  return (
    <div>
      {divisions.map((d) => (
        <Fragment key={d.key}>
          <MobileLink href={d.href} onNavigate={onNavigate} strong>
            {d.title}
          </MobileLink>
          {d.key === "instruments" && (
            <>
              {cats === null && <Loading />}
              {cats?.map((c) => (
                <div key={c.id}>
                  <MobileLink
                    href={`/medtrade/${c.slug}`}
                    onNavigate={onNavigate}
                    indent
                    editAt={MENU_RECORDS.medtradeCategories}
                  >
                    {c.name}
                  </MobileLink>
                  {c.children?.map((sub) => (
                    <MobileLink
                      key={sub.id}
                      href={`/medtrade/${sub.slug}`}
                      onNavigate={onNavigate}
                      deep
                      editAt={MENU_RECORDS.medtradeCategories}
                    >
                      {sub.name}
                    </MobileLink>
                  ))}
                </div>
              ))}
            </>
          )}
          {d.key === "systems" && (
            <>
              {systems === null && <Loading />}
              {systems?.map((p) => (
                <MobileLink
                  key={p.slug}
                  href={`/digihealth/product/${p.slug}`}
                  onNavigate={onNavigate}
                  indent
                  editAt={MENU_RECORDS.software}
                >
                  {p.name}
                </MobileLink>
              ))}
            </>
          )}
        </Fragment>
      ))}
    </div>
  );
}

function ServicesPanel({
  services,
  onNavigate,
}: {
  services: MegaItem[];
  onNavigate: () => void;
}) {
  return (
    <div>
      {services.map((s) => (
        <div key={s.key}>
          <MobileLink href={s.href} onNavigate={onNavigate} strong>
            {s.title}
          </MobileLink>
          {s.links?.map((l, i) => (
            <MobileLink key={i} href={l.href} onNavigate={onNavigate} indent>
              {l.label}
            </MobileLink>
          ))}
        </div>
      ))}
    </div>
  );
}

function Loading() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        padding: "6px 8px",
      }}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden
          style={{
            height: 22,
            borderRadius: 6,
            background:
              "linear-gradient(90deg, rgba(255,255,255,.06), rgba(255,255,255,.12) 50%, rgba(255,255,255,.06))",
          }}
        />
      ))}
    </div>
  );
}
