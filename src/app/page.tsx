import type { Metadata } from "next";
import Link from "next/link";
import { HomeStory } from "@/components/HomeStory";
import { Comparator } from "@/components/Comparator";
import { KOMMUNER, SOURCES } from "@/lib/data";
import { SITE_NAME, SITE_URL, openGraph } from "@/lib/site";
import { PAIR_PENDING_SCRIPT } from "@/lib/url-state";

const title = "Kommuneskat, daginstitution pris og grundskyld: sammenlign to kommuner";
const description =
  "Hvad koster det at bo i den ene kommune frem for den anden? Se forskellen om året i kommuneskat 2026, kirkeskat, vuggestue, børnehave, SFO og grundskyld. Tal fra Danmarks Statistik.";

export const metadata: Metadata = {
  title: { absolute: `${title} | ${SITE_NAME}` },
  description,
  alternates: { canonical: "/" },
  openGraph: openGraph(title, description, "/"),
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: "da",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Any",
  isAccessibleForFree: true,
  description,
  offers: { "@type": "Offer", price: "0", priceCurrency: "DKK" },
  isBasedOn: Object.values(SOURCES).map((s) => ({ "@type": "Dataset", name: `${s.table}: ${s.title}`, url: s.url })),
};

export default function Home() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mb-6 max-w-2xl sm:mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
          Hvad koster det at bo i den ene kommune frem for den anden?
        </h1>
        <p className="mt-3 text-base text-muted">
          Vælg to kommuner og jeres husstand. Du ser forskellen om året i kommuneskat, kirkeskat, pasning og grundskyld, med tal fra
          Danmarks Statistik.
        </p>
      </div>
      <noscript>
        <p className="mb-6 max-w-2xl border-l-4 border-warn pl-3 text-sm text-warn">
          Din browser kører ikke JavaScript. Du ser satser og takster for København og Frederiksberg, men kan ikke vælge andre kommuner
          eller regne med jeres husstand. Se tallene for hver kommune på listen nederst.
        </p>
      </noscript>
      {/* Before the comparator's HTML: a shared link must not first paint the build-time pair (see url-state.ts). */}
      <script dangerouslySetInnerHTML={{ __html: PAIR_PENDING_SCRIPT }} />
      <Comparator />
      <HomeStory />
      <details id="alle-kommuner" className="group mt-12 scroll-mt-4 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
          <span>Alle 98 kommuner: satser, takster og normering</span>
          <span className="shrink-0 text-sm font-normal underline">
            <span className="group-open:hidden">Vis</span>
            <span className="hidden group-open:inline">Skjul</span>
          </span>
        </summary>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-6">
          {KOMMUNER.map((k) => (
            <li key={k.code}>
              <Link href={`/kommune/${k.slug}`} className="inline-flex min-h-11 min-w-11 items-center text-sm text-ink underline">
                {k.name}
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </main>
  );
}
