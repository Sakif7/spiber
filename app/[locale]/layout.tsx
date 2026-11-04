import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import {
  Inter,
  Space_Grotesk,
  Instrument_Serif,
  JetBrains_Mono,
  Hind_Siliguri,
  Noto_Sans_JP,
} from "next/font/google";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/lib/site-config";
import { Providers } from "@/app/providers";
import "../globals.css";

// A variable font is asked for whole, never by listing weights: for a list,
// Google now and then answers with /l/font?kit=…&skey=… addresses, which
// Turbopack cannot read, and the build fails (CLAUDE.md).
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});
const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});
// Japanese (large CJK file) — only applied under [data-locale="ja"], so don't
// preload it on en/bn pages.
const notoSansJp = Noto_Sans_JP({
  variable: "--font-jp",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

const fontVars = `${inter.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable} ${jetbrains.variable} ${hind.variable} ${notoSansJp.variable}`;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: "#0d8f91",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: t("title"), template: `%s — ${t("brand")}` },
    description: t("description"),
    applicationName: t("brand"),
    appleWebApp: {
      capable: true,
      title: t("brand"),
      statusBarStyle: "default",
    },
    formatDetection: { telephone: false },
    alternates: {
      // as-needed prefixing: English is served at the bare path.
      languages: { en: "/", bn: "/bn", ja: "/ja", "x-default": "/" },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  // Enable static rendering for this locale.
  setRequestLocale(locale);

  // The user guide is long and read on the server alone: no page sends it along.
  const clientMessages = { ...(await getMessages()) };
  delete clientMessages.guide;

  return (
    <html
      lang={locale}
      data-locale={locale}
      data-scroll-behavior="smooth"
      className={fontVars}
      suppressHydrationWarning
    >
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
