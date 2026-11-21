import type { Metadata } from "next";
import Link from "next/link";
import { Comparator } from "@/components/Comparator";
import { OpenOnHash } from "@/components/OpenOnHash";
import { KOMMUNER, SOURCES } from "@/lib/data";
import { SITE_NAME, SITE_URL, openGraph } from "@/lib/site";

const title = "Kommuneskat, pris på daginstitution og grundskyld: sammenlign to kommuner";
const description =
  "Hvad koster det at bo i den ene kommune frem for den anden? Forskellen om året i skat, pasning og grundskyld. Tal fra Danmarks Statistik.";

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
    <main id="main" tabIndex={-1} className="focus:outline-none mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mb-6 max-w-2xl sm:mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
          Hvilken kommune er billigere for jer?
        </h1>
        {/* The H1 asks the question the answer sentence answers ("<Kommune> er <kr.> billigere om året"); the lede says
            what "billigere" covers, so the question never claims more than is compared (no housing, no prices). */}
        <p className="mt-3 text-base text-muted">
          Forskellen om året i kommuneskat, kirkeskat, pasning og grundskyld for jeres husstand.
          <span className="hidden sm:inline"> Tal fra Danmarks Statistik.</span>
        </p>
      </div>
      <noscript>
        <p className="mb-6 max-w-2xl border-l-4 border-warn pl-3 text-sm text-warn">
          Din browser kører ikke JavaScript. Du ser satser og takster for København og Frederiksberg, men kan ikke vælge andre kommuner
          eller regne med jeres husstand. Se tallene for hver kommune på listen nederst.
        </p>
      </noscript>
      <Comparator />
      {/* A list of links, not part of the sum: outlined on paper like the other blocks outside it. */}
      <details id="alle-kommuner" className="group mt-10 scroll-mt-4 rounded-2xl border border-line bg-paper p-4 sm:p-6">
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
      <OpenOnHash id="alle-kommuner" />
    </main>
  );
}
