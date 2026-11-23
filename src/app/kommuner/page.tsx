import type { Metadata } from "next";
import Link from "next/link";
import { Fig } from "@/components/Figure";
import { SourceLine } from "@/components/SourceLine";
import { KOMMUNER, NATIONAL, SOURCES } from "@/lib/data";
import { rankOf } from "@/lib/model";
import { NOT_PUBLISHED } from "@/lib/format";
import { openGraph } from "@/lib/site";

const YEAR = SOURCES.PSKAT.period;
const N = KOMMUNER.length;
const title = `Kommuneskat ${YEAR} i alle ${N} kommuner`;
const description = `Kommuneskat, kirkeskat og grundskyldspromille ${YEAR} for alle ${N} kommuner, fra laveste til højeste kommuneskat, med Danmarks Statistiks landsgennemsnit. Tal fra Danmarks Statistik (PSKAT).`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/kommuner" },
  openGraph: openGraph(title, description, "/kommuner"),
};

// Lowest kommuneskat first; a missing rate goes last and stays missing. Ties keep Danish alphabetical order.
const ALL_KOM = KOMMUNER.map((k) => k.tax.KOM);
const ROWS = [...KOMMUNER].sort((a, b) => {
  const x = a.tax.KOM;
  const y = b.tax.KOM;
  if (x === null || y === null) return x === y ? a.name.localeCompare(b.name, "da") : x === null ? 1 : -1;
  return x - y || a.name.localeCompare(b.name, "da");
});

// Padding only on the left of each figure column (and right of the last), so no two utilities fight over a side.
// Names and figures drop to the small size on phones so the four columns fit 375 px without scrolling.
const th = "py-2 pl-1.5 text-right align-bottom text-xs font-semibold sm:pl-3";
const td = "pl-1.5 text-right align-middle text-xs sm:pl-3 sm:text-sm";
const last = "pr-1.5 sm:pr-2";

export default function KommunerPage() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-3xl">
        <nav aria-label="Brødkrumme" className="mb-3 text-sm text-muted">
          <Link href="/" className="inline-flex min-h-11 items-center underline">
            Sammenlign kommuner
          </Link>{" "}
          / Alle kommuner
        </nav>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        <p className="mt-3 text-base text-muted">
          Satserne side om side, laveste kommuneskat først. Vælg en kommune for dens takster for pasning og normering, eller sammenlign
          to kommuner og se forskellen i kroner om året for jeres husstand.
        </p>
        <p className="mt-4">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center rounded-[10px] bg-ka px-5 text-base font-semibold text-surface no-underline hover:opacity-90"
          >
            Sammenlign to kommuner
          </Link>
        </p>
      </div>

      <section aria-labelledby="h-satser" data-testid="block-skat" className="mt-8 max-w-3xl rounded-2xl bg-surface px-3 py-4 shadow-panel sm:p-6">
        <h2 id="h-satser" className="mb-2 text-lg font-semibold">
          Skat {YEAR}, alle {N} kommuner
        </h2>
        {/* At 320 px the table may scroll on its own, never the page (WCAG 1.4.10 allows it for data tables). */}
        <div className="overflow-x-auto" role="region" aria-label="Tabel over satserne" tabIndex={0}>
        <table className="w-full border-collapse" data-testid="kommune-table">
          <caption className="sr-only">
            Kommuneskat, kirkeskat og grundskyldspromille {YEAR} i alle {N} kommuner, sorteret efter kommuneskat, laveste først
          </caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pl-1 text-left align-bottom text-xs font-semibold sm:pl-2">
                Kommune
              </th>
              <th scope="col" aria-sort="ascending" className={th}>
                Kom&shy;mune&shy;skat
              </th>
              <th scope="col" className={th}>
                Kirke&shy;skat
              </th>
              <th scope="col" className={`${th} ${last}`}>
                Grund&shy;skyld
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line bg-paper" data-testid="national-row">
              <th scope="row" className="py-2.5 pl-1 text-left text-sm font-semibold sm:pl-2">
                Hele landet
              </th>
              <td className={td}>
                <Fig table="PSKAT" area="000" series="KOM" value={NATIONAL.tax.KOM} format="pct" missing={NOT_PUBLISHED} />
              </td>
              <td className={td}>
                <Fig table="PSKAT" area="000" series="KIRKE" value={NATIONAL.tax.KIRKE} format="pct" missing={NOT_PUBLISHED} />
              </td>
              <td className={`${td} ${last}`}>
                <Fig table="PSKAT" area="000" series="GRUND" value={NATIONAL.tax.GRUND} format="promille" missing={NOT_PUBLISHED} />
              </td>
            </tr>
            {ROWS.map((k) => {
              const r = rankOf(k.tax.KOM, ALL_KOM);
              return (
                <tr key={k.code} className="border-b border-line last:border-b-0" data-rank={r ? `${r.rank}/${r.of}` : undefined}>
                  <th scope="row" className="pl-1 text-left text-xs font-normal sm:pl-2 sm:text-sm">
                    <span className="flex items-center">
                      <span className="num w-6 shrink-0 text-xs text-muted sm:w-8">{r ? r.rank : ""}</span>
                      <Link href={`/kommune/${k.slug}`} className="inline-flex min-h-11 min-w-11 items-center py-1 text-ink underline">
                        {k.name}
                      </Link>
                    </span>
                  </th>
                  <td className={td}>
                    <Fig table="PSKAT" area={k.code} series="KOM" value={k.tax.KOM} format="pct" missing={NOT_PUBLISHED} />
                  </td>
                  <td className={td}>
                    <Fig table="PSKAT" area={k.code} series="KIRKE" value={k.tax.KIRKE} format="pct" missing={NOT_PUBLISHED} />
                  </td>
                  <td className={`${td} ${last}`}>
                    <Fig table="PSKAT" area={k.code} series="GRUND" value={k.tax.GRUND} format="promille" missing={NOT_PUBLISHED} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          Hele landet er Danmarks Statistiks gennemsnit. Kirkeskat betales kun af medlemmer af folkekirken. Grundskyld er promille af
          grundværdien. Samme plads betyder samme kommuneskat.
        </p>
        <SourceLine source={SOURCES.PSKAT} />
      </section>
    </main>
  );
}
