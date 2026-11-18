"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { KOMMUNER, SOURCES, byCode, type Area, type CareCode } from "@/lib/data";
import { CARE_TYPES, compare, type CareType, type Comparison, type Household, type Line } from "@/lib/model";
import { kr, MISSING_CARE, NOT_PUBLISHED, parseKr, LUNCH_INCLUDED } from "@/lib/format";
import { pairQuery, readPair } from "@/lib/url-state";
import { KommuneCombobox } from "./KommuneCombobox";
import { Fig } from "./Figure";
import { SourceLine } from "./SourceLine";
import { Info2027 } from "./Info2027";

const OPTIONS = KOMMUNER.map((k) => ({ code: k.code, name: k.name }));
const MAX_CHILDREN = 4;

export function Comparator({ initialA = "101", initialB = "147" }: { initialA?: string; initialB?: string }) {
  const [codeA, setCodeA] = useState<string>(initialA);
  const [codeB, setCodeB] = useState<string>(initialB);
  const [adults, setAdults] = useState<1 | 2>(1);
  const [incomes, setIncomes] = useState(["", ""]);
  const [church, setChurch] = useState([false, false]);
  const [advanced, setAdvanced] = useState(false);
  const [children, setChildren] = useState<CareType[]>([]);
  const [land, setLand] = useState("");

  // Kommune choice from the URL (?a=&b=) after hydration. Nothing else is read from or written to the URL.
  useEffect(() => {
    const p = readPair(window.location.search);
    if (p.a) setCodeA(p.a);
    if (p.b) setCodeB(p.b);
  }, []);

  function setPair(a: string, b: string) {
    setCodeA(a);
    setCodeB(b);
    window.history.replaceState(null, "", `${window.location.pathname}${pairQuery(a, b)}`);
  }

  const A = byCode(codeA) as Area;
  const B = byCode(codeB) as Area;

  const household: Household = useMemo(
    () => ({
      incomeKind: advanced ? "taxable" : "gross",
      adults: Array.from({ length: adults }, (_, i) => ({ income: parseKr(incomes[i]) ?? 0, church: church[i] })),
      children,
      landValue: parseKr(land),
    }),
    [advanced, adults, incomes, church, children, land],
  );
  const result = useMemo(() => compare(A, B, household), [A, B, household]);

  const incomeLabel = advanced ? "skattepligtig indkomst om året" : "løn før skat om året";

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
      <form
        className="space-y-6 lg:sticky lg:top-4 lg:col-span-5 lg:self-start"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Kommuner og husstand"
      >
        <section aria-labelledby="h-kommuner" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
          <h2 id="h-kommuner" className="mb-4 text-lg font-semibold">
            To kommuner
          </h2>
          <div className="space-y-3">
            <KommuneCombobox label="Kommune A" tone="a" options={OPTIONS} value={codeA} onChange={(c) => setPair(c, codeB)} />
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setPair(codeB, codeA)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm text-ink hover:bg-paper"
              >
                <span aria-hidden="true">⇅</span> Byt om
              </button>
            </div>
            <KommuneCombobox label="Kommune B" tone="b" options={OPTIONS} value={codeB} onChange={(c) => setPair(codeA, c)} />
          </div>
        </section>

        <section aria-labelledby="h-husstand" className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
          <h2 id="h-husstand" className="mb-1 text-lg font-semibold">
            Jeres husstand
          </h2>
          <p className="mb-4 text-sm text-muted">Det, du skriver, bliver i din browser. Det sendes ikke nogen steder hen.</p>

          <fieldset className="mb-5">
            <legend className="mb-2 text-sm font-semibold">Voksne</legend>
            <div className="inline-grid grid-cols-2 rounded-[10px] border border-line p-1">
              {([1, 2] as const).map((n) => (
                <label
                  key={n}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[8px] px-4 text-sm ${adults === n ? "bg-ink font-semibold text-surface" : "text-ink"}`}
                >
                  <input type="radio" name="adults" className="sr-only" checked={adults === n} onChange={() => setAdults(n)} />
                  {n === 1 ? "1 voksen" : "2 voksne"}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-4">
            {Array.from({ length: adults }, (_, i) => (
              <div key={i} className="space-y-2">
                <label htmlFor={`income-${i}`} className="block text-sm font-semibold">
                  Voksen {i + 1}: {incomeLabel}
                </label>
                <div className="relative">
                  <input
                    id={`income-${i}`}
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={advanced ? "fx 380.000" : "fx 480.000"}
                    value={incomes[i]}
                    onChange={(e) => setIncomes((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
                    className="num block min-h-12 w-full rounded-[10px] border border-line bg-surface px-3 pr-12 text-base"
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
                    kr.
                  </span>
                </div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={church[i]}
                    onChange={(e) => setChurch((xs) => xs.map((x, j) => (j === i ? e.target.checked : x)))}
                    className="h-5 w-5 accent-[var(--a)]"
                  />
                  Voksen {i + 1} er medlem af folkekirken
                </label>
              </div>
            ))}
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-muted">
              <input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--a)]" />
              <span>
                <span className="font-semibold text-ink">Avanceret:</span> skriv skattepligtig indkomst (fx fra årsopgørelsen) i stedet for løn
              </span>
            </label>
          </div>

          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-semibold">Børn i pasning</legend>
            {children.length === 0 && <p className="mb-2 text-sm text-muted">Ingen børn tilføjet.</p>}
            <ul className="space-y-2">
              {children.map((c, i) => (
                <li key={i} className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`child-${i}`} className="mb-1 block text-sm">
                      Barn {i + 1}
                    </label>
                    <select
                      id={`child-${i}`}
                      value={c}
                      onChange={(e) => setChildren((xs) => xs.map((x, j) => (j === i ? (e.target.value as CareType) : x)))}
                      className="block min-h-12 w-full rounded-[10px] border border-line bg-surface px-3 text-base"
                    >
                      {CARE_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                          {t.age ? ` (${t.age})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setChildren((xs) => xs.filter((_, j) => j !== i))}
                    className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-[10px] border border-line px-3 text-sm text-ink hover:bg-paper"
                    aria-label={`Fjern barn ${i + 1}`}
                  >
                    Fjern
                  </button>
                </li>
              ))}
            </ul>
            {children.length < MAX_CHILDREN && (
              <button
                type="button"
                onClick={() => setChildren((xs) => [...xs, "vuggestue"])}
                className="mt-3 inline-flex min-h-11 items-center rounded-[10px] border border-ink px-4 text-sm font-semibold text-ink hover:bg-paper"
              >
                Tilføj barn
              </button>
            )}
          </fieldset>

          <div className="mt-6 space-y-1">
            <label htmlFor="land" className="block text-sm font-semibold">
              Grundværdi <span className="font-normal text-muted">(valgfri)</span>
            </label>
            <p id="land-hint" className="text-sm text-muted">
              Står på din ejendomsvurdering. Bruges kun til grundskyld.
            </p>
            <div className="relative">
              <input
                id="land"
                inputMode="numeric"
                autoComplete="off"
                aria-describedby="land-hint"
                placeholder="fx 1.500.000"
                value={land}
                onChange={(e) => setLand(e.target.value)}
                className="num block min-h-12 w-full rounded-[10px] border border-line bg-surface px-3 pr-12 text-base"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
                kr.
              </span>
            </div>
          </div>
        </section>
      </form>

      <div className="space-y-6 lg:col-span-7" aria-live="polite" aria-atomic="false">
        <TotalPanel result={result} A={A} B={B} />
        <TaxBlock result={result} A={A} B={B} advanced={advanced} />
        <CareBlock result={result} A={A} B={B} />
        <LandBlock result={result} A={A} B={B} />
        <RatioBlock A={A} B={B} />
        <Info2027 />
      </div>
    </div>
  );
}

function TotalPanel({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const counted = result.lines.filter((l) => l.inTotal);
  const excluded = result.excluded.length;
  return (
    <section aria-labelledby="h-total" data-testid="total" className="rounded-2xl border-2 border-ink bg-surface p-4 sm:p-6">
      <h2 id="h-total" className="text-sm font-semibold text-muted">
        Forskel om året, {A.name} mod {B.name}
      </h2>
      {counted.length === 0 ? (
        <p className="mt-2 text-lg">
          Skriv jeres løn, tilføj et barn eller en grundværdi, så regner vi forskellen ud i kroner. Satserne for de to kommuner står
          nedenfor.
        </p>
      ) : Math.round(result.total) === 0 ? (
        <p className="mt-2 text-xl font-semibold sm:text-2xl">Samme beløb i begge kommuner</p>
      ) : (
        <>
          <p className="mt-2 text-xl font-semibold sm:text-2xl">
            <span className={result.total < 0 ? "text-a" : "text-b"}>{result.total < 0 ? A.name : B.name}</span> er{" "}
            <span className="num whitespace-nowrap" data-testid="total-diff">
              {kr(Math.abs(result.total))}
            </span>{" "}
            billigere om året
          </p>
          <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
            <dt className="flex items-center gap-2">
              <Swatch tone="a" /> {A.name}
            </dt>
            <dd className="num text-right" data-testid="total-a">
              {kr(result.totalA)}
            </dd>
            <dt className="flex items-center gap-2">
              <Swatch tone="b" /> {B.name}
            </dt>
            <dd className="num text-right" data-testid="total-b">
              {kr(result.totalB)}
            </dd>
          </dl>
        </>
      )}
      {counted.length > 0 && (
        <p className="mt-3 text-sm text-muted">
          Summen af {counted.length === 1 ? "den linje" : `de ${counted.length} linjer`}, der kan regnes ud for begge kommuner. Beløbene er
          vejledende.
        </p>
      )}
      {excluded > 0 && (
        <p className="mt-3 rounded-[10px] bg-warn-soft px-3 py-2 text-sm text-warn" data-testid="excluded-note">
          {excluded === 1 ? "1 linje er" : `${excluded} linjer er`} ikke med i summen, fordi tallet mangler i den ene kommune. Se de gule
          markeringer nedenfor.
        </p>
      )}
    </section>
  );
}

function Swatch({ tone }: { tone: "a" | "b" }) {
  return <span aria-hidden="true" className={`inline-block h-3 w-3 shrink-0 rounded-[3px] ${tone === "a" ? "bg-a" : "bg-b"}`} />;
}

function Block({ id, title, children, testid }: { id: string; title: string; children: React.ReactNode; testid: string }) {
  return (
    <section aria-labelledby={id} data-testid={testid} className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
      <h2 id={id} className="mb-3 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const maxAbs = (lines: Line[]) => Math.max(1, ...lines.map((l) => Math.abs(l.diff ?? 0)));

/** Signed difference bar: grows from the centre towards the cheaper kommune, in that kommune's colour. */
function DiffBar({ line, scale, A, B }: { line: Line; scale: number; A: Area; B: Area }) {
  if (line.diff === null) {
    const missingIn = line.a.status === "missing" ? A.name : B.name;
    return (
      <p className="mt-2 rounded-[10px] bg-warn-soft px-3 py-2 text-sm text-warn" data-testid="line-excluded">
        Ikke med i summen: tallet mangler for {missingIn}.
      </p>
    );
  }
  const d = line.diff;
  const width = `${Math.min(50, (Math.abs(d) / scale) * 50)}%`;
  const cheaperA = d < 0;
  const sentence =
    Math.round(d) === 0 ? "Samme beløb" : `${cheaperA ? A.name : B.name} er ${kr(Math.abs(d))} billigere`;
  return (
    <div className="mt-2">
      <div className="relative h-2 rounded-full bg-paper" aria-hidden="true">
        <span className="absolute inset-y-[-3px] left-1/2 w-px bg-ink/40" />
        {Math.round(d) !== 0 && (
          <span
            className={`absolute inset-y-0 rounded-full ${cheaperA ? "right-1/2 bg-a" : "left-1/2 bg-b"}`}
            style={{ width }}
          />
        )}
      </div>
      <p className="mt-1 text-sm text-muted">{sentence}</p>
    </div>
  );
}

function SideRow({ tone, area, children, value }: { tone: "a" | "b"; area: Area; children?: React.ReactNode; value?: React.ReactNode }) {
  return (
    <>
      <dt className="flex min-w-0 items-center gap-2 text-sm">
        <Swatch tone={tone} />
        <span className="truncate">{area.name}</span>
      </dt>
      <dd className="text-right text-sm text-muted">{children}</dd>
      <dd className="text-right font-semibold">{value}</dd>
    </>
  );
}

function TaxLine({ line, A, B, scale }: { line: Line; A: Area; B: Area; scale: number }) {
  const computed = (s: Line["a"]) =>
    s.kr === null ? null : (
      <span className="num" data-computed={line.id}>
        {kr(s.kr)}
      </span>
    );
  return (
    <div data-testid="line" data-line={line.id} className="border-t border-line py-3 first:border-t-0 first:pt-0">
      <h3 className="text-base font-semibold">{line.label}</h3>
      <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1">
        <SideRow tone="a" area={A} value={computed(line.a)}>
          <Fig table={line.table} area={A.code} series={line.series} value={line.a.input} format={line.series === "GRUND" ? "promille" : "pct"} missing={NOT_PUBLISHED} />
        </SideRow>
        <SideRow tone="b" area={B} value={computed(line.b)}>
          <Fig table={line.table} area={B.code} series={line.series} value={line.b.input} format={line.series === "GRUND" ? "promille" : "pct"} missing={NOT_PUBLISHED} />
        </SideRow>
      </dl>
      <DiffBar line={line} scale={scale} A={A} B={B} />
    </div>
  );
}

function RateOnly({ label, series, format, A, B }: { label: string; series: "KOM" | "KIRKE" | "GRUND"; format: "pct" | "promille"; A: Area; B: Area }) {
  return (
    <div className="border-t border-line py-3 first:border-t-0 first:pt-0">
      <h3 className="text-base font-semibold">{label}</h3>
      <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1">
        {[
          ["a", A],
          ["b", B],
        ].map(([tone, area]) => (
          <div key={(area as Area).code} className="contents">
            <dt className="flex min-w-0 items-center gap-2 text-sm">
              <Swatch tone={tone as "a" | "b"} />
              <span className="truncate">{(area as Area).name}</span>
            </dt>
            <dd className="text-right font-semibold">
              <Fig table="PSKAT" area={(area as Area).code} series={series} value={(area as Area).tax[series]} format={format} missing={NOT_PUBLISHED} />
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function TaxBlock({ result, A, B, advanced }: { result: Comparison; A: Area; B: Area; advanced: boolean }) {
  const lines = result.lines.filter((l) => l.kind === "kommuneskat" || l.kind === "kirkeskat");
  const scale = maxAbs(result.lines);
  return (
    <Block id="h-skat" title="Kommuneskat og kirkeskat" testid="block-skat">
      {lines.length === 0 ? (
        <>
          <RateOnly label="Kommuneskat" series="KOM" format="pct" A={A} B={B} />
          <RateOnly label="Kirkeskat (kun medlemmer af folkekirken)" series="KIRKE" format="pct" A={A} B={B} />
        </>
      ) : (
        <>
          {lines.map((l) => (
            <TaxLine key={l.id} line={l} A={A} B={B} scale={scale} />
          ))}
          {!lines.some((l) => l.kind === "kirkeskat") && (
            <p className="text-sm text-muted">Ingen voksne er markeret som medlem af folkekirken, så kirkeskat er ikke med.</p>
          )}
        </>
      )}
      <p className="mt-3 text-sm text-muted">
        {advanced
          ? "Forenklet: satsen ganges med skattepligtig indkomst minus personfradrag."
          : "Forenklet: løn før skat minus am-bidrag, beskæftigelsesfradrag og jobfradrag giver skattepligtig indkomst. Satsen ganges med den minus personfradrag."}{" "}
        Pension, befordring, renter og skatteloftet er ikke med.{" "}
        <Link href="/metode#skat" className="underline">
          Sådan regner vi
        </Link>
      </p>
      <SourceLine source={SOURCES.PSKAT} />
    </Block>
  );
}

const CARE_ROWS: { label: string; code: CareCode; lunch?: CareCode }[] = [
  { label: "Dagpleje (0-2 år, inkl. frokost)", code: "F47" },
  { label: "Vuggestue (0-2 år)", code: "F03", lunch: "F58" },
  { label: "Børnehave (3-5 år)", code: "F50", lunch: "F59" },
  { label: "SFO (6-9 år)", code: "F55" },
];

function CareLine({ line, A, B, scale }: { line: Line; A: Area; B: Area; scale: number }) {
  const isLunch = line.kind === "frokost";
  const cell = (s: Line["a"], area: Area) => {
    if (isLunch && s.status === "missing" && s.input !== null) {
      // The care type itself does not exist here, so its lunch rate is not a figure for this household.
      return <span className="text-sm font-normal text-warn">{MISSING_CARE}</span>;
    }
    return (
      <Fig
        table="RES88"
        area={area.code}
        series={line.series}
        value={s.input}
        format={isLunch ? "lunch" : "kr"}
        missing={isLunch ? NOT_PUBLISHED : MISSING_CARE}
      />
    );
  };
  return (
    <div data-testid="line" data-line={line.id} className="border-t border-line py-3 first:border-t-0 first:pt-0">
      <h3 className="text-base font-semibold">
        {line.label}
        {line.detail ? <span className="font-normal text-muted"> ({line.detail})</span> : null}
      </h3>
      <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1">
        <dt className="flex min-w-0 items-center gap-2 text-sm">
          <Swatch tone="a" />
          <span className="truncate">{A.name}</span>
        </dt>
        <dd className="text-right font-semibold">{cell(line.a, A)}</dd>
        <dt className="flex min-w-0 items-center gap-2 text-sm">
          <Swatch tone="b" />
          <span className="truncate">{B.name}</span>
        </dt>
        <dd className="text-right font-semibold">{cell(line.b, B)}</dd>
      </dl>
      <DiffBar line={line} scale={scale} A={A} B={B} />
    </div>
  );
}

function CareBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const lines = result.lines.filter((l) => l.kind === "pasning" || l.kind === "frokost");
  const scale = maxAbs(result.lines);
  return (
    <Block id="h-pasning" title="Pasning: forældrebetaling om året" testid="block-pasning">
      <p className="mb-3 text-sm text-muted">Fuld takst før søskendetilskud og fripladstilskud. Kommunale og selvejende tilbud pr. 1. januar.</p>
      {lines.length === 0 ? (
        <>
          <p className="mb-3 text-sm">Tilføj et barn for at regne det med i summen. Her er taksterne:</p>
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Årstakster for pasning i {A.name} og {B.name}</caption>
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 font-normal">
                  Pasning
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  <span className="inline-flex items-center gap-1">
                    <Swatch tone="a" /> {A.name}
                  </span>
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  <span className="inline-flex items-center gap-1">
                    <Swatch tone="b" /> {B.name}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              {CARE_ROWS.flatMap((r) => {
                const rows = [
                  <tr key={r.code} className="border-t border-line">
                    <th scope="row" className="py-2 pr-2 font-normal">
                      {r.label}
                    </th>
                    <td className="py-2 pl-2 text-right font-semibold">
                      <Fig table="RES88" area={A.code} series={r.code} value={A.care[r.code]} format="kr" />
                    </td>
                    <td className="py-2 pl-2 text-right font-semibold">
                      <Fig table="RES88" area={B.code} series={r.code} value={B.care[r.code]} format="kr" />
                    </td>
                  </tr>,
                ];
                if (r.lunch)
                  rows.push(
                    <tr key={r.lunch}>
                      <th scope="row" className="py-1 pr-2 pl-3 font-normal text-muted">
                        + frokost
                      </th>
                      <td className="py-1 pl-2 text-right">
                        <Fig table="RES88" area={A.code} series={r.lunch} value={A.care[r.lunch]} format="lunch" missing={NOT_PUBLISHED} />
                      </td>
                      <td className="py-1 pl-2 text-right">
                        <Fig table="RES88" area={B.code} series={r.lunch} value={B.care[r.lunch]} format="lunch" missing={NOT_PUBLISHED} />
                      </td>
                    </tr>,
                  );
                return rows;
              })}
            </tbody>
          </table>
        </>
      ) : (
        lines.map((l) => <CareLine key={l.id} line={l} A={A} B={B} scale={scale} />)
      )}
      <p className="mt-3 text-sm text-muted">
        &quot;{LUNCH_INCLUDED}&quot; betyder, at kommunen har frokost med i den almindelige takst. &quot;{MISSING_CARE}&quot; betyder, at
        Danmarks Statistik angiver, at pasningstypen ikke findes i kommunen. Private institutioner er ikke med.
      </p>
      <SourceLine source={SOURCES.RES88} />
    </Block>
  );
}

function LandBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const line = result.lines.find((l) => l.kind === "grundskyld");
  return (
    <Block id="h-grundskyld" title="Grundskyld" testid="block-grundskyld">
      {line ? (
        <TaxLine line={{ ...line, label: "Grundskyld for en ny køber, vejledende" }} A={A} B={B} scale={maxAbs(result.lines)} />
      ) : (
        <RateOnly label="Grundskyldspromille" series="GRUND" format="promille" A={A} B={B} />
      )}
      <p className="mt-3 text-sm text-muted">
        Vejledende for en ny køber: promillen ganget med 80 % af grundværdien. Stigningsbegrænsning og skatterabat for nuværende ejere er
        ikke med. Det rigtige beløb for en bestemt bolig står på forskudsopgørelsen.{" "}
        <Link href="/metode#grundskyld" className="underline">
          Mere om grundskyld
        </Link>
      </p>
      <SourceLine source={SOURCES.PSKAT} extra="Samme promille som EJDSK2." />
    </Block>
  );
}

const RATIO_ROWS = [
  { code: "1" as const, label: "Dagpleje" },
  { code: "2" as const, label: "Daginstitution 0-2 år" },
  { code: "3" as const, label: "Daginstitution 3-5 år" },
];

function RatioBlock({ A, B }: { A: Area; B: Area }) {
  return (
    <Block id="h-normering" title="Normering: børn pr. voksen" testid="block-normering">
      <p className="mb-3 text-sm text-muted">
        Gennemsnitligt antal børn pr. voksen med pædagogiske opgaver. Et lavere tal betyder flere voksne pr. barn. Indgår ikke i summen.
      </p>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Normering i {A.name} og {B.name}</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-2 font-normal">
              Pasning
            </th>
            <th scope="col" className="py-2 text-right font-normal">
              <span className="inline-flex items-center gap-1">
                <Swatch tone="a" /> {A.name}
              </span>
            </th>
            <th scope="col" className="py-2 text-right font-normal">
              <span className="inline-flex items-center gap-1">
                <Swatch tone="b" /> {B.name}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {RATIO_ROWS.map((r) => (
            <tr key={r.code} className="border-t border-line">
              <th scope="row" className="py-2 pr-2 font-normal">
                {r.label}
              </th>
              <td className="py-2 pl-2 text-right font-semibold">
                <Fig table="BOERN8" area={A.code} series={r.code} value={A.ratio[r.code]} format="ratio" missing={NOT_PUBLISHED} />
              </td>
              <td className="py-2 pl-2 text-right font-semibold">
                <Fig table="BOERN8" area={B.code} series={r.code} value={B.ratio[r.code]} format="ratio" missing={NOT_PUBLISHED} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {(["1", "2", "3"] as const).some((c) => A.ratio[c] === 0 || B.ratio[c] === 0) && (
        <p className="mt-3 text-sm text-muted">0,0 er det tal, Danmarks Statistik offentliggør for kommunen.</p>
      )}
      <SourceLine source={SOURCES.BOERN8} extra="Opgjort i den kommune, hvor institutionen ligger." />
    </Block>
  );
}
