import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fig, type FigFormat } from "@/components/Figure";
import { SourceLine } from "@/components/SourceLine";
import { KOMMUNER, NATIONAL, SOURCES, bySlug, type Area, type CareCode, type Cell, type TableId } from "@/lib/data";
import { householdCare, rankOf } from "@/lib/model";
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

type Row = {
  label: string;
  detail?: string;
  table: TableId;
  series: string;
  get: (a: Area) => Cell;
  format: FigFormat;
  missing?: string;
  care?: CareCode;
  lunch?: CareCode;
  /** What the place among the kommuner is counted on, when it is not the shown cell (care: takst + frokost). */
  rankBy?: (a: Area) => Cell;
};

/** "3. laveste af 97" in the lower half, "22. højeste af 98" in the upper half. Ties say so. */
function rankText(value: Cell, all: Cell[]) {
  const r = rankOf(value, all);
  if (r === null || value === null) return null;
  const nums = all.filter((v): v is number => v !== null);
  const fromTop = nums.filter((v) => v > value).length + 1;
  const low = r.rank <= Math.ceil(r.of / 2);
  return {
    text: `${low ? r.rank : fromTop}. ${low ? "laveste" : "højeste"} af ${r.of}${r.tied ? " (delt plads)" : ""}`,
    rank: `${r.rank}/${r.of}`,
    pos: r.of > 1 ? (r.rank - 1) / (r.of - 1) : 0,
  };
}

const diffText = (r: Row, d: number) => {
  // A lunch row is ranked on takst + frokost, but hele landet only has a takst: say which figure this line compares.
  if (r.lunch) return `Taksten er ${diffAmount(r, d)}`;
  return diffAmount(r, d);
};

const diffAmount = (r: Row, d: number) => {
  const n = (x: number, f: number) => Math.abs(x).toLocaleString("da-DK", { minimumFractionDigits: f, maximumFractionDigits: f });
  const amount =
    r.format === "pct" ? `${n(d, 2)} procentpoint` : r.format === "promille" ? `${n(d, 2)} promillepoint` : r.format === "ratio" ? `${n(d, 1)}` : kr(Math.abs(d));
  if (Math.abs(d) < 1e-9) return "som hele landet";
  return `${amount} ${d < 0 ? "under" : "over"} hele landet`;
};

/** Position among the 98 on one shared scale: lowest on the left, highest on the right. */
function RankStrip({ pos }: { pos: number }) {
  return (
    <div className="mt-2" aria-hidden="true">
      <div className="relative h-2 rounded-full bg-paper">
        <span className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ka" style={{ left: `${pos * 100}%` }} />
      </div>
      <div className="mt-0.5 flex justify-between text-xs text-muted">
        <span>lavest</span>
        <span>højest</span>
      </div>
    </div>
  );
}

function FigureRows({ k, rows, rank }: { k: Area; rows: Row[]; rank: boolean }) {
  return (
    <div>
      {rows.map((r) => {
        const v = r.get(k);
        const n = r.get(NATIONAL);
        const rv = r.rankBy ? r.rankBy(k) : v;
        const rk = rank ? rankText(rv, KOMMUNER.map(r.rankBy ?? r.get)) : null;
        const rkText = rk ? `${rk.text}${r.rankBy ? ", med frokost" : ""}` : null;
        // Takst published, lunch rate not: there is no price to place this kommune on, so no place is shown.
        const noRank = rank && !!r.rankBy && v !== null && rv === null;
        const zeroNoCare = r.table === "BOERN8" && v === 0 && r.care && k.care[r.care] === null;
        const lunch = r.lunch ? k.care[r.lunch] : undefined;
        return (
          <div key={r.series} className="border-t border-line py-3 first:border-t-0 first:pt-0">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4">
              <h3 className="text-base font-semibold">
                {r.label}
                {r.detail ? <span className="font-normal text-muted"> ({r.detail})</span> : null}
              </h3>
              <p className="text-right text-lg font-semibold">
                <span className="sr-only">{k.name}: </span>
                {zeroNoCare ? <span aria-hidden="true">–</span> : <Fig table={r.table} area={k.code} series={r.series} value={v} format={r.format} missing={r.missing} />}
              </p>
              <p className="text-sm text-muted" data-rank={rk?.rank}>
                {zeroNoCare ? (
                  <span className="text-warn">
                    Findes ikke i kommunen. DST: <Fig table={r.table} area={k.code} series={r.series} value={v} format={r.format} />
                  </span>
                ) : rkText ? (
                  rkText
                ) : v !== null && n !== null ? (
                  diffText(r, v - n)
                ) : null}
              </p>
              <p className="text-right text-sm text-muted">
                Hele landet <Fig table={r.table} area="000" series={r.series} value={n} format={r.format} missing={NOT_PUBLISHED} />
              </p>
            </div>
            {r.lunch && v !== null && (
              <p className="text-sm text-muted">
                {lunch === 0 ? (
                  <>
                    Frokost: <Fig table="RES88" area={k.code} series={r.lunch} value={0} format="lunch" className="lowercase" />
                  </>
                ) : (
                  <>
                    + frokost <Fig table="RES88" area={k.code} series={r.lunch} value={lunch ?? null} format="kr" missing={NOT_PUBLISHED} />
                  </>
                )}
              </p>
            )}
            {noRank && (
              <p className="mt-1 text-sm text-warn" data-testid="no-rank">
                Ingen placering, fordi frokosttaksten ikke er offentliggjort.
              </p>
            )}
            {rk && v !== null && n !== null && (
              <>
                <RankStrip pos={rk.pos} />
                <p className="mt-1 text-sm text-muted">{diffText(r, v - n)}</p>
              </>
            )}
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
  { label: "Vuggestue", detail: "0-2 år", table: "RES88", series: "F03", get: (a) => a.care.F03, format: "kr", lunch: "F58", rankBy: (a) => householdCare(a, "F03", "F58") },
  { label: "Børnehave", detail: "3-5 år", table: "RES88", series: "F50", get: (a) => a.care.F50, format: "kr", lunch: "F59", rankBy: (a) => householdCare(a, "F50", "F59") },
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
        Satser og takster for {k.name} sammenlignet med hele landet, og kommunens plads blandt de 98 kommuner.
      </p>
      <p className="mt-4">
        <Link
          href={`/?a=${k.code}&b=${other}`}
          className="inline-flex min-h-12 items-center rounded-[10px] bg-ka px-5 text-base font-semibold text-surface no-underline hover:opacity-90"
        >
          Sammenlign {k.name}
        </Link>
      </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="space-y-6">
      <section aria-labelledby="h-skat" data-testid="block-skat" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-skat" className="mb-2 text-lg font-semibold">
          Skat {SOURCES.PSKAT.period}
        </h2>
        <FigureRows k={k} rows={TAX_ROWS} rank />
        <p className="mt-3 text-sm text-muted">Hele landet er Danmarks Statistiks gennemsnit. Kirkeskat betales kun af medlemmer af folkekirken.</p>
        <SourceLine source={SOURCES.PSKAT} />
      </section>

      <section aria-labelledby="h-normering" data-testid="block-normering" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-normering" className="mb-2 text-lg font-semibold">
          Normering {SOURCES.BOERN8.period}: børn pr. voksen
        </h2>
        <FigureRows k={k} rows={RATIO_ROWS} rank={false} />
        <p className="mt-3 text-sm text-muted">Et lavere tal betyder flere voksne pr. barn.</p>
        <SourceLine source={SOURCES.BOERN8} />
      </section>
      </div>

      <section aria-labelledby="h-pasning" data-testid="block-pasning" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-pasning" className="mb-2 text-lg font-semibold">
          Pasning: forældrebetaling om året, {SOURCES.RES88.period}
        </h2>
        <FigureRows k={k} rows={CARE_ROWS} rank />
        <p className="mt-3 text-sm text-muted">
          Fuld takst pr. 1. januar før søskendetilskud og fripladstilskud, kommunale og selvejende tilbud. Placeringen tæller kun kommuner,
          der har pasningstypen. Vuggestue og børnehave placeres efter takst + frokost, det forældrene betaler, så en kommune med frokost i
          taksten ikke ser dyrere ud. Kommuner uden offentliggjort frokosttakst er ikke med i den placering.
        </p>
        <SourceLine source={SOURCES.RES88} />
      </section>
      </div>
    </main>
  );
}
