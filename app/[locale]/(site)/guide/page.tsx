import { getTranslations, setRequestLocale } from "next-intl/server";
import { Container, PageHeader, Section } from "@/components/ui";
import { GuideBody } from "@/components/guide/guide-body";
import type { GuideBlock, GuideSection } from "@/lib/guide/types";
import { namespaceMetadata } from "@/lib/seo/metadata";
import { isSiteImageSlot } from "@/lib/site-content/images";
import { getSiteImage } from "@/lib/site-content/site-data";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(locale as Locale, "pages.guide", "/guide");
}

/**
 * A block as the catalogue holds it (`guide.sections.*.blocks`). `kind` is what the
 * code decides by; a person never sees or changes it.
 */
type CatalogueBlock =
  | Extract<GuideBlock, { kind: "text" | "steps" | "list" | "callout" }>
  /** One row of a table. Rows side by side are one table. */
  | { kind: "definition"; title: string; body: string }
  /** A screenshot: `slug` names both its file and its photo slot, `guide.<slug>`. */
  | { kind: "figure"; slug: string; caption: string }
  /** Added in the website editor: a title makes it a row, otherwise a paragraph. */
  | { kind: ""; title: string; body: string };

type CatalogueSection = Omit<GuideSection, "blocks"> & {
  blocks: CatalogueBlock[];
};

/** What the shared renderer takes, from what the catalogue holds. */
async function toGuideBlocks(blocks: CatalogueBlock[]): Promise<GuideBlock[]> {
  const out: GuideBlock[] = [];
  for (const block of blocks) {
    if (block.kind === "figure") {
      const slot = `guide.${block.slug}`;
      out.push({
        kind: "figure",
        figure: {
          src: block.slug,
          caption: block.caption,
          ...(isSiteImageSlot(slot)
            ? { slot, image: await getSiteImage(slot) }
            : {}),
        },
      });
    } else if (
      block.kind === "definition" ||
      (block.kind === "" && block.title)
    ) {
      const row = { term: block.title, def: block.body };
      const last = out[out.length - 1];
      if (last?.kind === "definitions") last.items.push(row);
      else out.push({ kind: "definitions", items: [row] });
    } else if (block.kind === "") {
      // A new entry with nothing typed in it yet takes no room.
      if (block.body) out.push({ kind: "text", body: block.body });
    } else {
      out.push(block);
    }
  }
  return out;
}

/**
 * The customer-facing user guide. It sits beside the policies in the footer
 * because that is where people look for "how does this work" material.
 *
 * The guide body is written in English for now, in all three catalogues; on the
 * other locales a line at the top says so rather than showing a half-translated
 * page.
 */
export default async function GuidePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "pages.guide" });
  const guide = await getTranslations({ locale, namespace: "guide" });
  const nav = await getTranslations({ locale, namespace: "nav" });

  const sections = await Promise.all(
    (guide.raw("sections") as CatalogueSection[]).map(async (section) => ({
      ...section,
      blocks: await toGuideBlocks(section.blocks),
    })),
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        breadcrumbs={[{ label: nav("home"), href: "/" }, { label: t("title") }]}
      />

      <Section py="clamp(32px, 5vw, 64px)">
        <Container>
          {locale !== "en" && (
            <p className="mb-6 rounded-lg border border-[color-mix(in_srgb,var(--color-brand)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-brand)_7%,transparent)] px-4 py-3 text-[13px] text-[var(--color-text)]">
              {t("englishOnly")}
            </p>
          )}
          <p className="mb-8 text-[13px] text-[var(--color-text-muted)]">
            {guide("updated")}
          </p>
          <GuideBody
            guide={{ title: t("title"), lede: t("description"), sections }}
            imageBase="/guide"
            tone="site"
          />
        </Container>
      </Section>
    </>
  );
}
