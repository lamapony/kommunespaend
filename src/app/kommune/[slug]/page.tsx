import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fig, type FigFormat } from "@/components/Figure";
import { SourceLine } from "@/components/SourceLine";
import { BTN_PRIMARY } from "@/components/ui";
import { KOMMUNER, NATIONAL, SOURCES, bySlug, type Area, type CareCode, type Cell, type TableId } from "@/lib/data";
import { rankOf } from "@/lib/model";
import { kr, MISSING_CARE, NOT_PUBLISHED } from "@/lib/format";
import { SITE_URL, openGraph } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return KOMMUNER.map((k) => ({ slug: k.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = bySlug((await params).slug);
  if (!k) return {};
  const title = `Kommuneskat ${k.name} ${SOURCES.PSKAT.period} og pris på daginstitution`;
  const description = `${k.name}: kommuneskat og grundskyld ${SOURCES.PSKAT.period}, pris på dagpleje, vuggestue, børnehave og SFO og normering, sammenlignet med hele landet.`;
  return { title, description, alternates: { canonical: `/kommune/${k.slug}` }, openGraph: openGraph(title, description, `/kommune/${k.slug}`) };
}

type Row = { label: string; detail?: string; table: TableId; series: string; get: (a: Area) => Cell; format: FigFormat; missing?: string; care?: CareCode; lunch?: CareCode; rankGet?: (a: Area) => Cell };

/**
 * "3. laveste af 97" in the lower half, "22. højeste af 98" in the upper half. A tie of 2-3 kommuner says "(delt
 * plads)"; a wider tie names the places it spans ("40.-74. laveste af 97"), because one place number cannot describe
 * a dot drawn at the middle of a 35-place group.
 */
function rankText(value: Cell, all: Cell[]) {
  const r = rankOf(value, all);
  if (r === null || value === null) return null;
  const nums = all.filter((v): v is number => v !== null);
  const above = nums.filter((v) => v > value).length;
  const span = nums.length - (r.rank - 1) - above;
  const low = r.pos <= 0.5;
  // Places counted from the end the label names: low end and high end of the tie group.
  const [first, last] = low ? [r.rank, r.rank + span - 1] : [above + 1, above + span];
  const word = low ? "laveste" : "højeste";
  // A wide tie that straddles the middle is neither "laveste" nor "højeste": count it from the bottom and say so.
  const lo = r.rank;
  const hi = r.rank + span - 1;
  // One pattern everywhere: "<place>. laveste|højeste af <n>". A span names the shared places itself, so it needs no
  // "(delt plads)"; a wide tie across the middle is counted from the low end.
  const text =
    span > 3 && lo <= r.of / 2 && hi > r.of / 2
      ? `${lo}.\u2013${hi}. laveste af ${r.of}`
      : span > 3
        ? `${first}.\u2013${last}. ${word} af ${r.of}`
        : `${first}. ${word} af ${r.of}${r.tied ? " (delt plads)" : ""}`;
  return { text, rank: `${r.rank}/${r.of}`, pos: r.pos };
}

/** Where a value (e.g. the national figure) falls on the same strip: the same rule as the dots, so equal values meet. */
function stripPos(value: Cell, all: Cell[]) {
  const nums = all.filter((v): v is number => v !== null);
  if (value === null || nums.length < 2) return null;
  return rankOf(value, nums)!.pos;
}

const diffText = (r: Row, d: number) => {
  const n = (x: number, f: number) => Math.abs(x).toLocaleString("da-DK", { minimumFractionDigits: f, maximumFractionDigits: f });
  if (Math.abs(d) < 1e-9) return "samme som hele landet";
  // Normering: say which way it goes in words ("færre børn pr. voksen"), not only "under/over".
  if (r.format === "ratio") return `${n(d, 1)} ${d < 0 ? "færre" : "flere"} børn pr. voksen end hele landet`;
  const amount = r.format === "pct" ? `${n(d, 2)} procentpoint` : r.format === "promille" ? `${n(d, 2)} promillepoint` : kr(Math.abs(d));
  return `${amount} ${d < 0 ? "under" : "over"} hele landet`;
};

/**
 * What a household pays for a care type: takst + frokost where the kommune charges lunch separately, the takst where
 * lunch is included (0) or there is no separate lunch row. Null when either published cell is missing.
 */
const pays = (r: Row) => (a: Area): Cell => {
  const takst = r.get(a);
  if (takst === null || !r.lunch) return takst;
  const lunch = a.care[r.lunch];
  return lunch === null ? null : takst + lunch;
};

/** Strip position inset by the dot's radius, so the lowest and highest dots sit inside the track. */
const at = (p: number) => `calc(0.5rem + ${p} * (100% - 1rem))`;

/**
 * Position among the kommuner on one shared scale: lowest on the left, highest on the right; tick = hele landet. The
 * track has muted end caps, so the dot's place can be read against both ends. The first strip of a card names its
 * ends ("lavest", "højest") instead of a key sentence.
 */
function RankStrip({ pos, national, ends = false }: { pos: number; national?: number | null; ends?: boolean }) {
  return (
    <div aria-hidden="true">
      {ends && (
        <div className="mt-2 flex justify-between text-xs text-muted sm:hidden">
          <span>lavest</span>
          <span>højest</span>
        </div>
      )}
      <div className={`relative ${ends ? "mt-1" : "mt-2"} h-3 rounded-[2px] sm:mt-1.5 border-x-2 border-muted bg-paper`} data-mark="track">
        <span data-mark="dot" className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ka" style={{ left: at(pos) }} />
        {/* The tick is drawn over the dot and overhangs it, so it stays visible when the kommune equals hele landet. */}
        {national != null && <span data-mark className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded-full bg-ink" style={{ left: at(national) }} />}
      </div>
    </div>
  );
}

/**
 * Once per page, above the blocks: how to read every strip (the kommune's dot, the national tick, lowest to highest).
 * The names are said once per screen, never as a legend in each card.
 */
function StripKey({ name }: { name: string }) {
  return (
    <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted" data-testid="strip-key">
      <span className="inline-flex items-center gap-1.5">
        <span data-mark aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-ka" /> {name}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span data-mark aria-hidden="true" className="inline-block h-3.5 w-0.5 rounded-full bg-ink" /> hele landet
      </span>
      <span>Hver streg går fra den laveste til den højeste kommune.</span>
    </p>
  );
}

/** From 640 px the strips share one column; its head names the ends once per block. */
function StripHead() {
  return (
    <div className="hidden sm:grid sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-x-8" aria-hidden="true">
      <span />
      <span className="flex justify-between text-xs text-muted">
        <span>lavest</span>
        <span>højest</span>
      </span>
    </div>
  );
}

/** Amber note for a missing or non-existent cell: the same look as on the comparator, never a zero. */
function Missing({ children }: { children: React.ReactNode }) {
  return <p className="mt-1 border-l-4 border-warn pl-3 text-sm text-warn">{children}</p>;
}

function FigureRows({ k, rows, rank }: { k: Area; rows: Row[]; rank: boolean }) {
  // The first strip in the card names its ends ("lavest", "højest"); rows without a strip (missing cell) are skipped.
  let endsShown = false;
  return (
    <div>
      {rows.map((r) => {
        const takst = r.get(k);
        const n = r.get(NATIONAL);
        const lunch = r.lunch ? k.care[r.lunch] : undefined;
        // Care with a separate lunch row: rank on what the household pays (takst + frokost) among the kommuner where
        // both cells are published. If this kommune's lunch rate is missing, rank on the takst alone and say so.
        const zeroNoCare = r.table === "BOERN8" && takst === 0 && !!r.care && k.care[r.care] === null;
        const sumRow = !!r.lunch && lunch !== null && takst !== null;
        const takstOnly = !!r.lunch && lunch === null && takst !== null;
        const value = sumRow ? pays(r)(k) : takst;
        const rankGet = sumRow ? pays(r) : (r.rankGet ?? r.get);
        const rk = rank && !zeroNoCare ? rankText(value, KOMMUNER.map(rankGet)) : null;
        // The national cell has no lunch figure, so it sits on the strip only when the strip is on the takst.
        const nPos = rank && !sumRow ? stripPos(n, KOMMUNER.map(r.rankGet ?? r.get)) : null;
        return (
          // From 640 px two columns: what the kommune has (label, figure, published cells) | where that puts it (strip,
          // place, hele landet). Every strip on the page then starts and ends at the same x.
          <div key={r.series} className="border-t border-line py-4 first:border-t-0 first:pt-0 sm:grid sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-x-8" data-row={r.series}>
            <div>
            {/* Label and figure share a line while they fit; with enlarged text the figure wraps under the label. */}
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="min-w-0 text-sm font-semibold">
                {r.label}
                {r.detail || sumRow || takstOnly ? (
                  <span className="block text-sm font-normal text-muted">
                    {[r.detail, takstOnly ? "kun takst" : null].filter(Boolean).join(", ")}
                  </span>
                ) : null}
              </h3>
              <p className="text-right text-lg font-semibold">
                <span className="sr-only">{k.name}: </span>
                {zeroNoCare ? null : sumRow && lunch !== 0 ? (
                  <span className="num whitespace-nowrap" data-computed={`${r.series}+${r.lunch}`}>
                    {kr(value as number)}
                  </span>
                ) : takst === null ? null : (
                  <Fig table={r.table} area={k.code} series={r.series} value={takst} format={r.format} />
                )}
              </p>
            </div>
            {zeroNoCare ? (
              <Missing>
                {MISSING_CARE}. Danmarks Statistik viser <Fig table={r.table} area={k.code} series={r.series} value={takst} format={r.format} className="text-warn" />.
              </Missing>
            ) : takst === null ? (
              <Missing>
                <Fig table={r.table} area={k.code} series={r.series} value={null} format={r.format} missing={r.missing} className="text-sm" />
              </Missing>
            ) : null}
            {r.lunch && takst !== null && lunch === null ? (
              <Missing>
                Frokost: <Fig table="RES88" area={k.code} series={r.lunch} value={null} format="kr" missing={NOT_PUBLISHED} className="lowercase" />
              </Missing>
            ) : r.lunch && takst !== null ? (
              // The same words as the comparator's care cells: "takst, inkl. frokost" or "takst X + frokost Y".
              <p className="text-sm text-muted">
                {lunch === 0 ? (
                  <>
                    takst, <Fig table="RES88" area={k.code} series={r.lunch} value={0} format="lunchShort" />
                  </>
                ) : (
                  <>
                    takst <Fig table={r.table} area={k.code} series={r.series} value={takst} format="kr" /> + frokost{" "}
                    <Fig table="RES88" area={k.code} series={r.lunch} value={lunch!} format="kr" />
                  </>
                )}
              </p>
            ) : null}
            </div>
            <div>
            {rk && (
              <>
                <RankStrip pos={rk.pos} national={nPos} ends={!endsShown && (endsShown = true)} />
                <p className="mt-1.5 text-sm" data-rank={rk.rank}>
                  <span className="font-semibold">{rk.text}</span>
                  {takstOnly ? <span className="text-muted"> efter takst alene</span> : null}
                </p>
              </>
            )}
            <p className="mt-0.5 text-sm text-muted">
              {!zeroNoCare && takst !== null && n !== null ? (
                <>
                  {/* Hele landet has no lunch figure, so a row that leads with takst + frokost names the takst it compares. */}
                  {r.lunch && sumRow && lunch !== 0 ? (
                    <>
                      Taksten <Fig table={r.table} area={k.code} series={r.series} value={takst} format={r.format} /> er{" "}
                    </>
                  ) : r.lunch ? (
                    "Taksten er "
                  ) : null}
                  {diffText(r, takst - n)} (
                  <Fig table={r.table} area="000" series={r.series} value={n} format={r.format} />)
                </>
              ) : (
                <>
                  Hele landet <Fig table={r.table} area="000" series={r.series} value={n} format={r.format} missing={NOT_PUBLISHED} />
                </>
              )}
            </p>
            {/* RES88 says the care type does not exist, yet BOERN8 has a ratio: the two tables are not the same year. */}
            {r.table === "BOERN8" && r.care && k.care[r.care] === null && takst !== null && takst > 0 ? (
              <p className="mt-1 text-sm text-muted" data-testid="year-note">{careYearNote(r.care, k.name)}</p>
            ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const TAX_ROWS: Row[] = [
  { label: "Kommuneskat", table: "PSKAT", series: "KOM", get: (a) => a.tax.KOM, format: "pct" },
  { label: "Kirkeskat", detail: "kun medlemmer af folkekirken", table: "PSKAT", series: "KIRKE", get: (a) => a.tax.KIRKE, format: "pct" },
  { label: "Grundskyldspromille", table: "PSKAT", series: "GRUND", get: (a) => a.tax.GRUND, format: "promille" },
];

const CARE_ROWS: Row[] = [
  { label: "Dagpleje", detail: "0-2 år, inkl. frokost", table: "RES88", series: "F47", get: (a) => a.care.F47, format: "kr", missing: MISSING_CARE },
  { label: "Vuggestue", detail: "0-2 år", table: "RES88", series: "F03", get: (a) => a.care.F03, format: "kr", lunch: "F58", missing: MISSING_CARE },
  { label: "Børnehave", detail: "3-5 år", table: "RES88", series: "F50", get: (a) => a.care.F50, format: "kr", lunch: "F59", missing: MISSING_CARE },
  { label: "SFO", detail: "6-9 år", table: "RES88", series: "F55", get: (a) => a.care.F55, format: "kr", missing: MISSING_CARE },
];

/** A published 0,0 where the care type does not exist (RES88 '..') is not a ratio, so it is left out of the ranking. */
const ratioRow = (label: string, series: "1" | "2" | "3", care: CareCode): Row => ({
  label,
  table: "BOERN8",
  series,
  get: (a) => a.ratio[series],
  rankGet: (a) => (a.ratio[series] === 0 && a.care[care] === null ? null : a.ratio[series]),
  format: "ratio",
  missing: NOT_PUBLISHED,
  care,
});

const RATIO_ROWS: Row[] = [ratioRow("Dagpleje", "1", "F47"), ratioRow("Daginstitution 0-2 år", "2", "F03"), ratioRow("Daginstitution 3-5 år", "3", "F50")];

/** The place a row's strip shows, by the same rules as the row itself (null when there is no strip). */
function placeOf(k: Area, r: Row) {
  const takst = r.get(k);
  const lunch = r.lunch ? k.care[r.lunch] : undefined;
  const zeroNoCare = r.table === "BOERN8" && takst === 0 && !!r.care && k.care[r.care] === null;
  if (zeroNoCare || takst === null) return null;
  const sumRow = !!r.lunch && lunch !== null;
  return rankText(sumRow ? pays(r)(k) : takst, KOMMUNER.map(sumRow ? pays(r) : (r.rankGet ?? r.get)))?.text ?? null;
}

/**
 * Variant B: an index under the lede, one line per block, each row's place in the same words as the row below. It
 * links to the block; it is not a second set of figures (no values, no strips).
 */
const SHOW_INDEX = process.env.NEXT_PUBLIC_KS_KOMMUNE_INDEX === "1";
function PlaceIndex({ k }: { k: Area }) {
  const groups: [string, string, Row[]][] = [
    ["Skat", "h-skat", TAX_ROWS],
    ["Pasning", "h-pasning", CARE_ROWS],
    ["Normering", "h-normering", RATIO_ROWS],
  ];
  return (
    <dl className="mt-6 max-w-3xl space-y-2 border-l-2 border-ink pl-4 text-sm" data-testid="place-index">
      {groups.map(([title, id, rows]) => (
        <div key={id}>
          <dt className="inline font-semibold">
            <a href={`#${id}`} className="underline">
              {title}
            </a>
            :{" "}
          </dt>
          <dd className="inline">
            {rows
              .map((r) => {
                const place = placeOf(k, r);
                return `${r.label.replace("Daginstitution ", "")} ${place ?? (r.table === "PSKAT" ? NOT_PUBLISHED.toLowerCase() : "ikke placeret")}`;
              })
              .join(", ")}
            .
          </dd>
        </div>
      ))}
    </dl>
  );
}

const CARE_WORD: Partial<Record<CareCode, string>> = { F47: "dagpleje", F03: "vuggestue", F50: "børnehave" };

/** Why a normering figure can sit next to "Findes ikke i kommunen" under Pasning: different tables, maybe different years. */
function careYearNote(care: CareCode, name: string) {
  const word = CARE_WORD[care] ?? "denne pasningstype";
  return SOURCES.RES88.period !== SOURCES.BOERN8.period
    ? `Taksterne for ${SOURCES.RES88.period} (RES88) viser ingen ${word} i ${name}; normeringen er fra ${SOURCES.BOERN8.period}.`
    : `Taksttabellen RES88 viser ingen ${word} i ${name}, men normeringstabellen BOERN8 har et tal.`;
}

export default async function KommunePage({ params }: Props) {
  const k = bySlug((await params).slug);
  if (!k) notFound();
  const other = k.code === "101" ? "147" : "101";
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Sammenlign kommuner", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: `${k.name} Kommune`, item: `${SITE_URL}/kommune/${k.slug}` },
    ],
  };
  return (
    <main id="main" tabIndex={-1} className="focus:outline-none mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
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
            className={BTN_PRIMARY}
          >
            Sammenlign {k.name}
          </Link>
        </p>
      </div>

      {SHOW_INDEX ? <PlaceIndex k={k} /> : null}
      <StripKey name={k.name} />
      {/* One column of blocks in reading order (Skat, Pasning, Normering), each row's strip in the same column. */}
      <div className="mt-4 max-w-4xl space-y-6">
        <section aria-labelledby="h-skat" data-testid="block-skat" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
          <h2 id="h-skat" className="text-lg font-semibold sm:text-xl">
            Skat {SOURCES.PSKAT.period}
          </h2>
          <p className="mb-3 text-sm text-muted">Skatteprocenter og grundskyldspromille. Et lavere tal betyder lavere skat.</p>
          <StripHead />
          <FigureRows k={k} rows={TAX_ROWS} rank />
          <p className="mt-3 text-sm text-muted">Hele landet er Danmarks Statistiks gennemsnit.</p>
          <SourceLine source={SOURCES.PSKAT} />
        </section>

        <section aria-labelledby="h-pasning" data-testid="block-pasning" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
          <h2 id="h-pasning" className="text-lg font-semibold sm:text-xl">
            Pasning {SOURCES.RES88.period}
          </h2>
          <p className="mb-3 text-sm text-muted">Forældrebetaling om året for et barn, med frokost hvor den koster ekstra.</p>
          <StripHead />
          <FigureRows k={k} rows={CARE_ROWS} rank />
          <p className="mt-3 text-sm text-muted">
            Fuld takst pr. 1. januar før søskendetilskud og fripladstilskud, kommunale og selvejende tilbud. Vuggestue og børnehave placeres efter
            takst + frokost blandt kommuner, der har offentliggjort begge; for hele landet findes kun taksten.{" "}
            <Link href="/metode#placering" className="underline">
              Sådan placerer vi
            </Link>
          </p>
          <SourceLine source={SOURCES.RES88} />
        </section>

        <section aria-labelledby="h-normering" data-testid="block-normering" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
          <h2 id="h-normering" className="text-lg font-semibold sm:text-xl">
            Normering {SOURCES.BOERN8.period}
          </h2>
          <p className="mb-3 text-sm text-muted">Børn pr. voksen. Et lavere tal betyder flere voksne pr. barn.</p>
          <StripHead />
          <FigureRows k={k} rows={RATIO_ROWS} rank />
          <p className="mt-3 text-sm text-muted">
            Kommuner uden pasningstypen (0,0) er ikke med i placeringen.{" "}
            <Link href="/metode#placering" className="underline">
              Sådan placerer vi
            </Link>
          </p>
          <SourceLine source={SOURCES.BOERN8} />
        </section>
      </div>
    </main>
  );
}
