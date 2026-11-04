import { setRequestLocale } from "next-intl/server";

import { Section, Container } from "@/components/ui";
import { JsonLd } from "@/components/ui/json-ld";
import { PageSections } from "@/components/site-editor/page-sections";
import { localBusinessJsonLd } from "@/lib/seo/jsonld";
import { namespaceMetadata } from "@/lib/seo/metadata";
import type { Locale } from "@/i18n/routing";

import { ContactHero } from "@/components/contact/contact-hero";
import { ContactForm } from "@/components/contact/contact-form";
import { LocationPanel } from "@/components/contact/location-panel";
import { QuickContact } from "@/components/contact/quick-contact";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return namespaceMetadata(locale as Locale, "contact.meta", "/contact");
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <JsonLd data={localBusinessJsonLd(locale as Locale)} />
      <PageSections page="contact">
        <ContactHero key="hero" />

        <Section key="form" style={{ background: "var(--color-bg)" }}>
          <Container>
            <div
              className="equal-2col"
              style={{
                display: "grid",
                gridTemplateColumns: "1.05fr 0.95fr",
                gap: "clamp(24px, 3.5vw, 44px)",
                alignItems: "stretch",
              }}
            >
              <ContactForm />
              <LocationPanel />
            </div>
          </Container>
        </Section>

        <QuickContact key="quick" />
      </PageSections>
    </>
  );
}
