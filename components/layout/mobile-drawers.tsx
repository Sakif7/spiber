"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link } from "@/i18n/navigation";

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
 * One top section open at a time; Marketplace / Products / Systems / Services
 * lazy-fetch their catalog data on first expand and cache it. Subcategory depth
 * is intentionally cut on mobile: category taps jump to the listing page.
 */
export function MobileDrawers({
  products,
  services,
  onNavigate,
}: {
  products: MegaItem[];
  services: MegaItem[];
  onNavigate: () => void;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState<string | null>(null);
  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column" }}>
      <Section
        id="kart"
        label={t("marketplace")}
        open={open === "kart"}
        onToggle={() => toggle("kart")}
      >
        <MarketplacePanel onNavigate={onNavigate} />
      </Section>

      <Section
        id="products"
        label={t("products")}
        open={open === "products"}
        onToggle={() => toggle("products")}
      >
        <ProductsPanel divisions={products} onNavigate={onNavigate} />
      </Section>

      <Section
        id="services"
        label={t("services")}
        open={open === "services"}
        onToggle={() => toggle("services")}
      >
        <ServicesPanel services={services} onNavigate={onNavigate} />
      </Section>
    </div>
  );
}

/**
 * Stand-alone Company accordion — rendered after the Blog link so the mobile
 * order matches desktop (… Blog, Company). The six company pages are static
 * links, so no lazy fetch.
 */
export function MobileCompanyDrawer({
  items,
  onNavigate,
}: {
  items: MegaItem[];
  onNavigate: () => void;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  return (
    <div style={{ width: "100%" }}>
      <Section
        id="company"
        label={t("company")}
        open={open}
        onToggle={() => setOpen((o) => !o)}
      >
        <div>
          {items.map((it) => (
            <MobileLink
              key={it.key}
              href={it.href}
              onNavigate={onNavigate}
              strong
            >
              {it.title}
            </MobileLink>
          ))}
        </div>
      </Section>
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
}: {
  href: string;
  onNavigate: () => void;
  children: React.ReactNode;
  strong?: boolean;
  indent?: boolean;
  /** Second-level (subcategory) indent. */
  deep?: boolean;
}) {
  const padLeft = deep ? 28 : indent ? 16 : 8;
  return (
    <Link
      href={href}
      onClick={onNavigate}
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
      <MobileLink href="/kart" onNavigate={onNavigate} strong>
        {t("shopAll")}
      </MobileLink>
      {cats === null && <Loading />}
      {cats?.map((c) => (
        <MobileLink
          key={c.slug}
          href={`/kart/category/${c.slug}`}
          onNavigate={onNavigate}
          indent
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

  const instruments = divisions.find((d) => d.key === "instruments");
  const systemsDiv = divisions.find((d) => d.key === "systems");

  return (
    <div>
      {instruments && (
        <>
          <MobileLink href={instruments.href} onNavigate={onNavigate} strong>
            {instruments.title}
          </MobileLink>
          {cats === null && <Loading />}
          {cats?.map((c) => (
            <div key={c.id}>
              <MobileLink
                href={`/medtrade/${c.slug}`}
                onNavigate={onNavigate}
                indent
              >
                {c.name}
              </MobileLink>
              {c.children?.map((sub) => (
                <MobileLink
                  key={sub.id}
                  href={`/medtrade/${sub.slug}`}
                  onNavigate={onNavigate}
                  deep
                >
                  {sub.name}
                </MobileLink>
              ))}
            </div>
          ))}
        </>
      )}
      {systemsDiv && (
        <>
          <MobileLink href={systemsDiv.href} onNavigate={onNavigate} strong>
            {systemsDiv.title}
          </MobileLink>
          {systems === null && <Loading />}
          {systems?.map((p) => (
            <MobileLink
              key={p.slug}
              href={`/digihealth/product/${p.slug}`}
              onNavigate={onNavigate}
              indent
            >
              {p.name}
            </MobileLink>
          ))}
        </>
      )}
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
          {s.links?.map((l) => (
            <MobileLink
              key={l.href + l.label}
              href={l.href}
              onNavigate={onNavigate}
              indent
            >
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
