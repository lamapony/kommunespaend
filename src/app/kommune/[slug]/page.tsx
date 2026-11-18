import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fig, type FigFormat } from "@/components/Figure";
import { SourceLine } from "@/components/SourceLine";
import { KOMMUNER, NATIONAL, SOURCES, bySlug, type Area, type Cell, type TableId } from "@/lib/data";
import { rankOf } from "@/lib/model";
import { NOT_PUBLISHED } from "@/lib/format";
import { openGraph } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return KOMMUNER.map((k) => ({ slug: k.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = bySlug((await params).slug);
  if (!k) return {};
  const title = `Kommuneskat ${k.name} ${SOURCES.PSKAT.period} og daginstitution pris`;
  const description = `${k.name} Kommune: kommuneskat, kirkeskat og grundskyldspromille ${SOURCES.PSKAT.period}, pris på dagpleje, vuggestue, børnehave og SFO ${SOURCES.RES88.period} og normering ${SOURCES.BOERN8.period}, sammenlignet med hele landet. Tal fra Danmarks Statistik.`;
  return { title, description, alternates: { canonical: `/kommune/${k.slug}` }, openGraph: openGraph(title, description, `/kommune/${k.slug}`) };
}

type Row = { label: string; table: TableId; series: string; get: (a: Area) => Cell; format: FigFormat; rank?: boolean; missing?: string };

function RankText({ value, all, label }: { value: Cell; all: Cell[]; label: string }) {
  const r = rankOf(value, all);
  if (!r) return <span className="text-sm text-muted">Ikke rangeret</span>;
  return (
    <span className="text-sm text-muted" data-rank={`${r.rank}/${r.of}`}>
      Nr. {r.rank} af {r.of}
      {r.tied ? " (delt)" : ""}
      <span className="sr-only"> for {label}, hvor 1 er lavest</span>
    </span>
  );
}

function FigureTable({ k, rows, caption, rankNote }: { k: Area; rows: Row[]; caption: string; rankNote: boolean }) {
  return (
    <table className="w-full text-left text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-muted">
          <th scope="col" className="py-2 font-normal">
            <span className="sr-only">Sats</span>
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            {k.name}
          </th>
          <th scope="col" className="py-2 text-right font-normal">
            Hele landet
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.series} className="border-t border-line align-top">
            <th scope="row" className="py-3 pr-2 font-normal">
              <span className="block text-base text-ink">{r.label}</span>
              {rankNote && r.rank !== false && <RankText value={r.get(k)} all={KOMMUNER.map(r.get)} label={r.label} />}
            </th>
            <td className="py-3 pl-2 text-right text-base font-semibold">
              <Fig table={r.table} area={k.code} series={r.series} value={r.get(k)} format={r.format} missing={r.missing} />
            </td>
            <td className="py-3 pl-2 text-right text-base">
              <Fig table={r.table} area="000" series={r.series} value={r.get(NATIONAL)} format={r.format} missing={NOT_PUBLISHED} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const TAX_ROWS: Row[] = [
  { label: "Kommuneskat", table: "PSKAT", series: "KOM", get: (a) => a.tax.KOM, format: "pct" },
  { label: "Kirkeskat", table: "PSKAT", series: "KIRKE", get: (a) => a.tax.KIRKE, format: "pct" },
  { label: "Grundskyldspromille", table: "PSKAT", series: "GRUND", get: (a) => a.tax.GRUND, format: "promille" },
];

const CARE_ROWS: Row[] = [
  { label: "Dagpleje (0-2 år, inkl. frokost)", table: "RES88", series: "F47", get: (a) => a.care.F47, format: "kr" },
  { label: "Vuggestue (0-2 år)", table: "RES88", series: "F03", get: (a) => a.care.F03, format: "kr" },
  { label: "Frokost 0-2 år", table: "RES88", series: "F58", get: (a) => a.care.F58, format: "lunch", rank: false, missing: NOT_PUBLISHED },
  { label: "Børnehave (3-5 år)", table: "RES88", series: "F50", get: (a) => a.care.F50, format: "kr" },
  { label: "Frokost 3-5 år", table: "RES88", series: "F59", get: (a) => a.care.F59, format: "lunch", rank: false, missing: NOT_PUBLISHED },
  { label: "SFO (6-9 år)", table: "RES88", series: "F55", get: (a) => a.care.F55, format: "kr" },
];

const RATIO_ROWS: Row[] = [
  { label: "Dagpleje", table: "BOERN8", series: "1", get: (a) => a.ratio["1"], format: "ratio", missing: NOT_PUBLISHED },
  { label: "Daginstitution 0-2 år", table: "BOERN8", series: "2", get: (a) => a.ratio["2"], format: "ratio", missing: NOT_PUBLISHED },
  { label: "Daginstitution 3-5 år", table: "BOERN8", series: "3", get: (a) => a.ratio["3"], format: "ratio", missing: NOT_PUBLISHED },
];

export default async function KommunePage({ params }: Props) {
  const k = bySlug((await params).slug);
  if (!k) notFound();
  const other = k.code === "101" ? "147" : "101";
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 pt-6 sm:px-6 sm:pt-10">
      <nav aria-label="Brødkrumme" className="mb-3 text-sm text-muted">
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Sammenlign kommuner
        </Link>{" "}
        / {k.name}
      </nav>
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{k.name} Kommune: skat, pasning og normering</h1>
      <p className="mt-3 text-base text-muted">
        Satser og takster for {k.name} sammenlignet med hele landet. Placeringen går fra 1 (lavest) til 98 (højest).
      </p>
      <p className="mt-4">
        <Link
          href={`/?a=${k.code}&b=${other}`}
          className="inline-flex min-h-12 items-center rounded-[10px] bg-a px-5 text-base font-semibold text-surface no-underline hover:opacity-90"
        >
          Sammenlign {k.name} med en anden kommune
        </Link>
      </p>

      <section aria-labelledby="h-skat" data-testid="block-skat" className="mt-8 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-skat" className="mb-2 text-lg font-semibold">
          Skat {SOURCES.PSKAT.period}
        </h2>
        <FigureTable k={k} rows={TAX_ROWS} caption={`Skattesatser ${k.name} og hele landet`} rankNote />
        <p className="mt-3 text-sm text-muted">Hele landet er Danmarks Statistiks gennemsnit. Kirkeskat betales kun af medlemmer af folkekirken.</p>
        <SourceLine source={SOURCES.PSKAT} />
      </section>

      <section aria-labelledby="h-pasning" data-testid="block-pasning" className="mt-6 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-pasning" className="mb-2 text-lg font-semibold">
          Pasning: forældrebetaling om året, {SOURCES.RES88.period}
        </h2>
        <FigureTable k={k} rows={CARE_ROWS} caption={`Årstakster ${k.name} og hele landet`} rankNote />
        <p className="mt-3 text-sm text-muted">
          Fuld takst pr. 1. januar før søskendetilskud og fripladstilskud, kommunale og selvejende tilbud. Placeringen tæller kun kommuner,
          der har pasningstypen.
        </p>
        <SourceLine source={SOURCES.RES88} />
      </section>

      <section aria-labelledby="h-normering" data-testid="block-normering" className="mt-6 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-normering" className="mb-2 text-lg font-semibold">
          Normering {SOURCES.BOERN8.period}: børn pr. voksen
        </h2>
        <FigureTable k={k} rows={RATIO_ROWS} caption={`Normering ${k.name} og hele landet`} rankNote={false} />
        <p className="mt-3 text-sm text-muted">Et lavere tal betyder flere voksne pr. barn.</p>
        <SourceLine source={SOURCES.BOERN8} />
      </section>
    </main>
  );
}
