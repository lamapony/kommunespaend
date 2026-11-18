import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import { Footer, Header, SampleBanner } from "@/components/Site";
import { INDEXABLE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Self-hosted at build time by next/font (no request to Google at runtime). Latin subset covers æ, ø, å.
const brand = Public_Sans({ subsets: ["latin"], weight: ["400", "600"], display: "swap", variable: "--font-brand" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Kommuneskat, daginstitution pris og grundskyld: sammenlign to kommuner", template: `%s | ${SITE_NAME}` },
  description:
    "Sammenlign to kommuner: kommuneskat 2026, kirkeskat, pris på vuggestue, børnehave og SFO, grundskyld og normering. Tal fra Danmarks Statistik.",
  applicationName: SITE_NAME,
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: "website", locale: "da_DK", siteName: SITE_NAME, images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f2f5f4" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="da" className={brand.variable}>
      <body className="antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Spring til indhold
        </a>
        <SampleBanner />
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
