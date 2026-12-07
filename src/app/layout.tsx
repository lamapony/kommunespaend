import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer, Header, SampleBanner } from "@/components/Site";
import { INDEXABLE, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

// Public Sans (SIL OFL 1.1, see src/app/fonts/OFL.txt), latin subset incl. æ, ø, å, variable weight. Committed to
// the repo so neither the build nor the browser contacts a font service.
const brand = localFont({
  src: "./fonts/PublicSans-latin-var.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-brand",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Kommuneskat, daginstitution pris og grundskyld: sammenlign to kommuner", template: `%s | ${SITE_NAME}` },
  description:
    "Sammenlign to kommuner: kommuneskat 2026, kirkeskat, pris på vuggestue, børnehave og SFO, grundskyld og normering. Tal fra Danmarks Statistik.",
  applicationName: SITE_NAME,
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { type: "website", locale: "da_DK", siteName: SITE_NAME, images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_NAME }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  // Approved logo mark (direction A). SVG first for browsers that take it, PNG fallbacks, Apple home-screen icon.
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-64.png", type: "image/png", sizes: "64x64" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f2f5f4" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the home page's inline script may add data-pair="pending" before React hydrates.
    <html lang="da" className={brand.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2">
          Spring til indhold
        </a>
        <SampleBanner />
        <Header />
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
