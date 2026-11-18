import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fig, type FigFormat } from "@/components/Figure";
import { SourceLine } from "@/components/SourceLine";
import { KOMMUNER, NATIONAL, SOURCES, bySlug, type Area, type CareCode, type Cell, type TableId } from "@/lib/data";
import { rankOf } from "@/lib/model";
import { kr, NOT_PUBLISHED } from "@/lib/format";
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

type Row = { label: string; detail?: string; table: TableId; series: string; get: (a: Area) => Cell; format: FigFormat; rank?: boolean; missing?: string; care?: CareCode };

function rankText(value: Cell, all: Cell[]) {
  const r = rankOf(value, all);
  if (!r) return null;
  return { text: `${r.rank}. laveste af ${r.of}${r.tied ? " (delt plads)" : ""}`, rank: `${r.rank}/${r.of}` };
}

const unitDiff = (r: Row, d: number) =>
  r.format === "pct"
    ? `${Math.abs(d).toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} procentpoint`
    : r.format === "promille"
      ? `${Math.abs(d).toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} promillepoint`
      : r.format === "ratio"
        ? `${Math.abs(d).toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} barn pr. voksen`
        : kr(Math.abs(d));

/** Signed bar against Hele landet: right of the axis = higher than the national figure, left = lower. */
function NationalBar({ r, k }: { r: Row; k: Area }) {
  const v = r.get(k);
  const n = r.get(NATIONAL);
  if (v === null || n === null || r.format === "lunch") return null;
  const d = v - n;
  const spread = Math.max(...KOMMUNER.map((x) => r.get(x)).filter((x): x is number => x !== null).map((x) => Math.abs(x - n)), 1e-9);
  const width = `${Math.min(50, (Math.abs(d) / spread) * 50)}%`;
  const same = Math.abs(d) < 1e-9;
  return (
    <div className="mt-2">
      <div className="relative h-2 rounded-full bg-paper" aria-hidden="true">
        <span className="absolute -inset-y-1 left-1/2 w-px bg-ink/40" />
        {!same && <span className={`absolute inset-y-0 rounded-full bg-ka ${d < 0 ? "right-1/2" : "left-1/2"}`} style={{ width }} />}
      </div>
      <p className="mt-1 text-sm text-muted">
        {same ? "Som hele landet" : `${unitDiff(r, d)} ${d < 0 ? "under" : "over"} hele landet`}
      </p>
    </div>
  );
}

function FigureRows({ k, rows, rank }: { k: Area; rows: Row[]; rank: boolean }) {
  return (
    <div>
      {rows.map((r) => {
        const rk = rank && r.rank !== false ? rankText(r.get(k), KOMMUNER.map(r.get)) : null;
        const v = r.get(k);
        const zeroNoCare = r.table === "BOERN8" && v === 0 && r.care && k.care[r.care] === null;
        return (
          <div key={r.series} className="border-t border-line py-3 first:border-t-0 first:pt-0">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-base font-semibold">
                {r.label}
                {r.detail ? <span className="block text-sm font-normal text-muted">{r.detail}</span> : null}
              </h3>
              <p className="text-right text-lg font-semibold">
                <span className="sr-only">{k.name}: </span>
                <Fig table={r.table} area={k.code} series={r.series} value={v} format={r.format} missing={r.missing} className={zeroNoCare ? "font-normal text-muted" : ""} />
                {zeroNoCare && <span className="block text-sm font-normal text-warn">Findes ikke i kommunen</span>}
              </p>
            </div>
            <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-4 text-sm text-muted">
              <span data-rank={rk?.rank}>{rk ? rk.text : ""}</span>
              <span>
                Hele landet{" "}
                <Fig table={r.table} area="000" series={r.series} value={r.get(NATIONAL)} format={r.format} missing={NOT_PUBLISHED} />
              </span>
            </div>
            {!zeroNoCare && <NationalBar r={r} k={k} />}
          </div>
        );
      })}
    </div>
  );
}

const TAX_ROWS: Row[] = [
  { label: "Kommuneskat", table: "PSKAT", series: "KOM", get: (a) => a.tax.KOM, format: "pct" },
  { label: "Kirkeskat", table: "PSKAT", series: "KIRKE", get: (a) => a.tax.KIRKE, format: "pct" },
  { label: "Grundskyldspromille", table: "PSKAT", series: "GRUND", get: (a) => a.tax.GRUND, format: "promille" },
];

const CARE_ROWS: Row[] = [
  { label: "Dagpleje", detail: "0-2 år, inkl. frokost", table: "RES88", series: "F47", get: (a) => a.care.F47, format: "kr" },
  { label: "Vuggestue", detail: "0-2 år", table: "RES88", series: "F03", get: (a) => a.care.F03, format: "kr" },
  { label: "Frokost 0-2 år", table: "RES88", series: "F58", get: (a) => a.care.F58, format: "lunch", rank: false, missing: NOT_PUBLISHED },
  { label: "Børnehave", detail: "3-5 år", table: "RES88", series: "F50", get: (a) => a.care.F50, format: "kr" },
  { label: "Frokost 3-5 år", table: "RES88", series: "F59", get: (a) => a.care.F59, format: "lunch", rank: false, missing: NOT_PUBLISHED },
  { label: "SFO", detail: "6-9 år", table: "RES88", series: "F55", get: (a) => a.care.F55, format: "kr" },
];

const RATIO_ROWS: Row[] = [
  { label: "Dagpleje", table: "BOERN8", series: "1", get: (a) => a.ratio["1"], format: "ratio", missing: NOT_PUBLISHED, care: "F47" },
  { label: "Daginstitution 0-2 år", table: "BOERN8", series: "2", get: (a) => a.ratio["2"], format: "ratio", missing: NOT_PUBLISHED, care: "F03" },
  { label: "Daginstitution 3-5 år", table: "BOERN8", series: "3", get: (a) => a.ratio["3"], format: "ratio", missing: NOT_PUBLISHED, care: "F50" },
];

export default async function KommunePage({ params }: Props) {
  const k = bySlug((await params).slug);
  if (!k) notFound();
  const other = k.code === "101" ? "147" : "101";
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-3xl">
      <nav aria-label="Brødkrumme" className="mb-3 text-sm text-muted">
        <Link href="/" className="inline-flex min-h-11 items-center underline">
          Sammenlign kommuner
        </Link>{" "}
        / {k.name}
      </nav>
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{k.name} Kommune: skat, pasning og normering</h1>
      <p className="mt-3 text-base text-muted">
        Satser og takster for {k.name} sammenlignet med hele landet, og kommunens plads blandt de 98 kommuner regnet fra den laveste.
      </p>
      <p className="mt-4">
        <Link
          href={`/?a=${k.code}&b=${other}`}
          className="inline-flex min-h-12 items-center rounded-[10px] bg-ka px-5 text-base font-semibold text-surface no-underline hover:opacity-90"
        >
          Sammenlign {k.name}
        </Link>
      </p>

      <section aria-labelledby="h-skat" data-testid="block-skat" className="mt-8 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-skat" className="mb-2 text-lg font-semibold">
          Skat {SOURCES.PSKAT.period}
        </h2>
        <FigureRows k={k} rows={TAX_ROWS} rank />
        <p className="mt-3 text-sm text-muted">Hele landet er Danmarks Statistiks gennemsnit. Kirkeskat betales kun af medlemmer af folkekirken.</p>
        <SourceLine source={SOURCES.PSKAT} />
      </section>

      <section aria-labelledby="h-pasning" data-testid="block-pasning" className="mt-6 rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-pasning" className="mb-2 text-lg font-semibold">
          Pasning: forældrebetaling om året, {SOURCES.RES88.period}
        </h2>
        <FigureRows k={k} rows={CARE_ROWS} rank />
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
        <FigureRows k={k} rows={RATIO_ROWS} rank={false} />
        <p className="mt-3 text-sm text-muted">Et lavere tal betyder flere voksne pr. barn.</p>
        <SourceLine source={SOURCES.BOERN8} />
      </section>
      </div>
    </main>
  );
}
