"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { KOMMUNER, SOURCES, byCode, type Area, type CareCode } from "@/lib/data";
import { CARE_TYPES, compare, type CareType, type Comparison, type Household, type Line } from "@/lib/model";
import { groupKr, kr, MISSING_CARE, NOT_PUBLISHED, parseKr, LUNCH_INCLUDED } from "@/lib/format";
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
        className="space-y-6 lg:col-span-5"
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
            <div className="inline-grid grid-cols-2 rounded-[10px] bg-paper p-1">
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
                    onBlur={(e) => setIncomes((xs) => xs.map((x, j) => (j === i ? groupKr(e.target.value) : x)))}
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
                    className="h-5 w-5 accent-[var(--ka)]"
                  />
                  Voksen {i + 1} er medlem af folkekirken
                </label>
              </div>
            ))}
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-muted">
              <input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--ka)]" />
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
                onBlur={(e) => setLand(groupKr(e.target.value))}
                className="num block min-h-12 w-full rounded-[10px] border border-line bg-surface px-3 pr-12 text-base"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
                kr.
              </span>
            </div>
          </div>
        </section>
      </form>

      <div className="space-y-6 lg:col-span-7">
        <TotalPanel result={result} A={A} B={B} />
        <TaxBlock result={result} A={A} B={B} advanced={advanced} churchMembers={church.slice(0, adults).flatMap((c, i) => (c ? [i + 1] : []))} />
        <CareBlock result={result} A={A} B={B} />
        <LandBlock result={result} A={A} B={B} />
        <RatioBlock A={A} B={B} />
        <Info2027 />
      </div>
      <PhoneTotalBar result={result} A={A} B={B} />
    </div>
  );
}

/** The answer in one sentence. Used by the total panel and the phone bar. */
function answer(result: Comparison, A: Area, B: Area) {
  if (!result.lines.some((l) => l.inTotal)) return null;
  if (Math.round(result.total) === 0) return { cheaper: null, amount: 0 };
  return { cheaper: result.total < 0 ? A : B, tone: result.total < 0 ? ("a" as const) : ("b" as const), amount: Math.abs(result.total) };
}

function Legend({ A, B, compact = false }: { A: Area; B: Area; compact?: boolean }) {
  return (
    <div className={`grid grid-cols-2 gap-3 text-sm ${compact ? "text-muted" : "font-semibold"}`}>
      <span className={`flex min-w-0 items-center gap-2 border-ka pt-1.5 ${compact ? "border-t-2" : "border-t-4"}`}>
        <span className="truncate">{A.name}</span>
      </span>
      <span className={`flex min-w-0 items-center gap-2 border-kb pt-1.5 ${compact ? "border-t-2" : "border-t-4"}`}>
        <span className="truncate">{B.name}</span>
      </span>
    </div>
  );
}

function TotalPanel({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const ans = answer(result, A, B);
  const excluded = new Set(result.excluded.map((l) => l.id.replace(/-frokost$/, "-pasning"))).size;
  return (
    <section
      id="total"
      aria-labelledby="h-total"
      data-testid="total"
      className="scroll-mt-4 rounded-2xl bg-surface p-4 shadow-panel sm:p-6"
    >
      <h2 id="h-total" className="mb-3 text-sm font-semibold text-muted">
        Forskel om året
      </h2>
      <Legend A={A} B={B} />
      <div aria-live="polite">
        {!ans ? (
          <p className="mt-4 text-base">Skriv jeres løn, tilføj et barn eller en grundværdi, så regner vi forskellen ud i kroner.</p>
        ) : ans.amount === 0 ? (
          <p className="mt-4 text-xl font-semibold">Samme beløb i begge kommuner</p>
        ) : (
          <>
            <p className="mt-4 text-xl font-semibold text-balance sm:text-2xl">
              <span className={ans.tone === "a" ? "text-ka" : "text-kb"}>{ans.cheaper!.name}</span> er{" "}
              <span className="num whitespace-nowrap" data-testid="total-diff">
                {kr(ans.amount)}
              </span>{" "}
              billigere om året
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
              <p>
                <span className="block text-muted">I alt<span className="sr-only">, {A.name}</span></span>
                <span className="num text-base font-semibold" data-testid="total-a">{kr(result.totalA)}</span>
              </p>
              <p>
                <span className="block text-muted">I alt<span className="sr-only">, {B.name}</span></span>
                <span className="num text-base font-semibold" data-testid="total-b">{kr(result.totalB)}</span>
              </p>
            </div>
          </>
        )}
        {ans && <p className="mt-3 text-sm text-muted">Skat, pasning og grundskyld i alt for jeres husstand. Vejledende.</p>}
        {excluded > 0 && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="excluded-note">
            {excluded === 1 ? "1 linje er" : `${excluded} linjer er`} ikke med i summen, fordi tallet mangler i den ene kommune.
          </p>
        )}
      </div>
    </section>
  );
}

/** The answer stays in view at the bottom of the screen while the total panel is scrolled away. */
function PhoneTotalBar({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const ans = answer(result, A, B);
  const [panelVisible, setPanelVisible] = useState(true);
  useEffect(() => {
    const el = document.getElementById("total");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPanelVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (!ans || panelVisible) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-panel backdrop-blur">
      <div className="mx-auto max-w-6xl">
      <a href="#total" data-testid="phone-total" className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink no-underline">
        <span>
          {ans.amount === 0 ? (
            "Samme beløb i begge kommuner"
          ) : (
            <>
              <strong className={ans.tone === "a" ? "text-ka" : "text-kb"}>{ans.cheaper!.name}</strong> er{" "}
              <strong className="num whitespace-nowrap">{kr(ans.amount)}</strong> billigere om året
            </>
          )}
        </span>
        <span className="shrink-0 underline">Se summen</span>
      </a>
      </div>
    </div>
  );
}

function Block({ id, title, children, testid, A, B }: { id: string; title: string; children: React.ReactNode; testid: string; A: Area; B: Area }) {
  return (
    <section aria-labelledby={id} data-testid={testid} className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
      <h2 id={id} className="mb-3 text-lg font-semibold">
        {title}
      </h2>
      <div className="mb-3" aria-hidden="true">
        <Legend A={A} B={B} compact />
      </div>
      {children}
    </section>
  );
}

const maxAbs = (lines: Line[]) => Math.max(1, ...lines.map((l) => Math.abs(l.diff ?? 0)));

/** Signed difference bar: grows from the centre towards the cheaper kommune, in that kommune's colour. */
function DiffBar({ diff, scale, A, B }: { diff: number; scale: number; A: Area; B: Area }) {
  const width = `${Math.min(50, (Math.abs(diff) / scale) * 50)}%`;
  const cheaperA = diff < 0;
  const same = Math.round(diff) === 0;
  return (
    <div className="mt-2">
      <div className="relative h-2 rounded-full bg-paper" aria-hidden="true">
        <span className="absolute -inset-y-1 left-1/2 w-px bg-ink/40" />
        {!same && <span className={`absolute inset-y-0 rounded-full ${cheaperA ? "right-1/2 bg-ka" : "left-1/2 bg-kb"}`} style={{ width }} />}
      </div>
      <p className="mt-1 text-sm text-muted">{same ? "Samme beløb" : `${cheaperA ? A.name : B.name} er ${kr(Math.abs(diff))} billigere`}</p>
    </div>
  );
}

function Excluded({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="line-excluded">
      {children}
    </p>
  );
}

/** One comparison row: label, then kommune A and B side by side (main value, optional sub value). */
function PairRow({
  id,
  label,
  detail,
  A,
  B,
  a,
  b,
  aSub,
  bSub,
  children,
}: {
  id?: string;
  label: string;
  detail?: string;
  A: Area;
  B: Area;
  a: React.ReactNode;
  b: React.ReactNode;
  aSub?: React.ReactNode;
  bSub?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div data-testid={id ? "line" : undefined} data-line={id} className="border-t border-line py-3 first:border-t-0 first:pt-0">
      <h3 className="text-base font-semibold">
        {label}
        {detail ? <span className="font-normal text-muted"> ({detail})</span> : null}
      </h3>
      <div className="mt-1 grid grid-cols-2 gap-3">
        {[
          ["a", A, a, aSub, "border-ka"],
          ["b", B, b, bSub, "border-kb"],
        ].map(([sideKey, area, main, sub, border]) => (
          // Keyed by side, not kommune code: the same kommune may be picked twice.
          <div key={sideKey as string} className={`border-l-2 pl-2 ${border as string}`}>
            <span className="sr-only">{(area as Area).name}: </span>
            <span className="block text-lg font-semibold">{main as React.ReactNode}</span>
            {sub ? <span className="block text-sm text-muted">{sub as React.ReactNode}</span> : null}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}

const fmtFor = (series: string) => (series === "GRUND" ? "promille" : "pct");

function TaxRow({ line, A, B, scale }: { line: Line; A: Area; B: Area; scale: number }) {
  const main = (s: Line["a"]) =>
    s.kr === null ? (
      <span className="text-sm font-normal text-warn">{NOT_PUBLISHED}</span>
    ) : (
      <span className="num" data-computed={line.id}>
        {kr(s.kr)}
      </span>
    );
  const sub = (area: Area, s: Line["a"]) => (
    <>
      {line.series === "GRUND" ? "promille " : "sats "}
      <Fig table={line.table} area={area.code} series={line.series} value={s.input} format={fmtFor(line.series)} missing={NOT_PUBLISHED} />
    </>
  );
  return (
    <PairRow id={line.id} label={line.label} detail={line.detail} A={A} B={B} a={main(line.a)} b={main(line.b)} aSub={sub(A, line.a)} bSub={sub(B, line.b)}>
      {line.diff === null ? (
        <Excluded>Ikke med i summen: tallet mangler for {line.a.kr === null ? A.name : B.name}.</Excluded>
      ) : (
        <DiffBar diff={line.diff} scale={scale} A={A} B={B} />
      )}
    </PairRow>
  );
}

function RateRow({ label, series, A, B }: { label: string; series: "KOM" | "KIRKE" | "GRUND"; A: Area; B: Area }) {
  const fig = (area: Area) => (
    <Fig table="PSKAT" area={area.code} series={series} value={area.tax[series]} format={fmtFor(series)} missing={NOT_PUBLISHED} />
  );
  return <PairRow label={label} A={A} B={B} a={fig(A)} b={fig(B)} />;
}

function TaxBlock({ result, A, B, advanced, churchMembers }: { result: Comparison; A: Area; B: Area; advanced: boolean; churchMembers: number[] }) {
  const lines = result.lines
    .filter((l) => l.kind === "kommuneskat" || l.kind === "kirkeskat")
    .map((l) => (l.kind === "kirkeskat" ? { ...l, detail: `voksen ${churchMembers.join(" og ")}` } : l));
  const scale = maxAbs(result.lines);
  return (
    <Block id="h-skat" title="Skat" testid="block-skat" A={A} B={B}>
      {lines.length === 0 ? (
        <>
          <RateRow label="Kommuneskat" series="KOM" A={A} B={B} />
          <RateRow label="Kirkeskat, kun medlemmer af folkekirken" series="KIRKE" A={A} B={B} />
        </>
      ) : (
        <>
          {lines.map((l) => (
            <TaxRow key={l.id} line={l} A={A} B={B} scale={scale} />
          ))}
          {!lines.some((l) => l.kind === "kirkeskat") && <p className="text-sm text-muted">Ingen voksne er medlem af folkekirken, så kirkeskat er ikke med.</p>}
        </>
      )}
      <p className="mt-3 text-sm text-muted">
        {advanced
          ? "Forenklet: satsen ganges med skattepligtig indkomst minus personfradrag."
          : "Forenklet: løn minus am-bidrag, beskæftigelsesfradrag, jobfradrag og personfradrag. Satsen ganges med resten."}{" "}
        Pension, befordring, renter og skatteloftet er ikke med.{" "}
        <Link href="/metode#skat" className="underline">
          Sådan regner vi
        </Link>
      </p>
      <SourceLine source={SOURCES.PSKAT} />
    </Block>
  );
}

/** Care rate plus lunch for one kommune, from published cells. Lunch '..' is left out (and flagged). */
function careSum(area: Area, code: CareCode, lunch: CareCode | undefined): { kr: number | null; lunchMissing: boolean } {
  const c = area.care[code];
  if (c === null) return { kr: null, lunchMissing: false };
  if (!lunch) return { kr: c, lunchMissing: false };
  const l = area.care[lunch];
  return l === null ? { kr: c, lunchMissing: true } : { kr: c + l, lunchMissing: false };
}

/** Main figure: the yearly amount (care + lunch). Sub line: the published cells it is made of. */
function careCells({ area, code, lunch, testid }: { area: Area; code: CareCode; lunch?: CareCode; testid?: string }) {
  const sum = careSum(area, code, lunch);
  const main =
    sum.kr === null ? (
      <Fig table="RES88" area={area.code} series={code} value={null} format="kr" missing={MISSING_CARE} />
    ) : !lunch ? (
      <Fig table="RES88" area={area.code} series={code} value={area.care[code]} format="kr" />
    ) : (
      <span className="num whitespace-nowrap" data-computed={testid}>
        {kr(sum.kr)}
      </span>
    );
  const sub =
    sum.kr !== null && lunch ? (
      <>
        takst <Fig table="RES88" area={area.code} series={code} value={area.care[code]} format="kr" />
        {area.care[lunch] === 0 ? (
          <>
            , frokost <Fig table="RES88" area={area.code} series={lunch} value={0} format="lunch" className="lowercase" />
          </>
        ) : (
          <>
            {" "}
            + frokost <Fig table="RES88" area={area.code} series={lunch} value={area.care[lunch]} format="kr" missing={NOT_PUBLISHED} />
          </>
        )}
      </>
    ) : undefined;
  return { main, sub, sum };
}

/** One child: care rate plus lunch where the kommune charges it separately. One bar for both. */
function ChildRow({ care, lunch, A, B, scale }: { care: Line; lunch?: Line; A: Area; B: Area; scale: number }) {
  const code = care.series as CareCode;
  const l = lunch?.series as CareCode | undefined;
  const ca = careCells({ area: A, code, lunch: l, testid: care.id });
  const cb = careCells({ area: B, code, lunch: l, testid: care.id });
  const diff = (care.diff ?? 0) + (lunch?.inTotal ? (lunch.diff ?? 0) : 0);
  return (
    <PairRow id={care.id} label={care.label} detail={care.detail} A={A} B={B} a={ca.main} b={cb.main} aSub={ca.sub} bSub={cb.sub}>
      {care.diff === null ? (
        <Excluded>Ikke med i summen: {care.a.status === "missing" ? A.name : B.name} har ikke denne pasningstype.</Excluded>
      ) : (
        <>
          <DiffBar diff={diff} scale={scale} A={A} B={B} />
          {lunch && !lunch.inTotal && (
            <Excluded>Frokost er ikke med: frokosttaksten er ikke offentliggjort for {lunch.a.kr === null ? A.name : B.name}.</Excluded>
          )}
        </>
      )}
    </PairRow>
  );
}

const CARE_ROWS: { label: string; detail: string; code: CareCode; lunch?: CareCode }[] = [
  { label: "Dagpleje", detail: "0-2 år, inkl. frokost", code: "F47" },
  { label: "Vuggestue", detail: "0-2 år", code: "F03", lunch: "F58" },
  { label: "Børnehave", detail: "3-5 år", code: "F50", lunch: "F59" },
  { label: "SFO", detail: "6-9 år", code: "F55" },
];

function CareBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const cares = result.lines.filter((l) => l.kind === "pasning");
  const shownCodes = cares.length ? cares.flatMap((l) => [l.series, CARE_TYPES.find((t) => t.code === l.series)?.lunch]) : CARE_ROWS.flatMap((r) => [r.code, r.lunch]);
  const anyLunchZero = shownCodes.some((c) => (c === "F58" || c === "F59") && (A.care[c] === 0 || B.care[c] === 0));
  const anyMissing = shownCodes.some((c) => c && (A.care[c as CareCode] === null || B.care[c as CareCode] === null));
  // Empty state: the rates alone already give a kroner answer per care type, so each row gets its bar.
  const emptyRows = CARE_ROWS.map((r) => ({ r, a: careSum(A, r.code, r.lunch), b: careSum(B, r.code, r.lunch) }));
  const emptyScale = Math.max(1, ...emptyRows.map((x) => (x.a.kr !== null && x.b.kr !== null ? Math.abs(x.a.kr - x.b.kr) : 0)));
  return (
    <Block id="h-pasning" title="Pasning om året" testid="block-pasning" A={A} B={B}>
      <p className="mb-3 text-sm text-muted">Fuld takst pr. barn før søskendetilskud og fripladstilskud, pr. 1. januar.</p>
      {cares.length === 0 ? (
        <>
          <p className="mb-3 text-sm">Tilføj et barn i formularen for at regne pasning med i summen.</p>
          {emptyRows.map(({ r, a, b }) => {
            const ca = careCells({ area: A, code: r.code, lunch: r.lunch, testid: `takst-${r.code}` });
            const cb = careCells({ area: B, code: r.code, lunch: r.lunch, testid: `takst-${r.code}` });
            return (
              <PairRow key={r.code} label={r.label} detail={r.detail} A={A} B={B} a={ca.main} b={cb.main} aSub={ca.sub} bSub={cb.sub}>
                {a.kr === null || b.kr === null ? (
                  <Excluded>Kan ikke sammenlignes: {a.kr === null ? A.name : B.name} har ikke denne pasningstype.</Excluded>
                ) : (
                  <>
                    <DiffBar diff={a.kr - b.kr} scale={emptyScale} A={A} B={B} />
                    {(a.lunchMissing || b.lunchMissing) && (
                      <Excluded>Frokost er ikke med: frokosttaksten er ikke offentliggjort for {a.lunchMissing ? A.name : B.name}.</Excluded>
                    )}
                  </>
                )}
              </PairRow>
            );
          })}
        </>
      ) : (
        cares.map((l) => (
          <ChildRow key={l.id} care={l} lunch={result.lines.find((x) => x.id === l.id.replace("-pasning", "-frokost"))} A={A} B={B} scale={maxAbs(result.lines)} />
        ))
      )}
      {(anyLunchZero || anyMissing) && (
        <p className="mt-3 text-sm text-muted">
          {anyLunchZero && <>&quot;Frokost {LUNCH_INCLUDED.toLowerCase()}&quot; betyder, at frokost er med i den almindelige takst. </>}
          {anyMissing && <>&quot;{MISSING_CARE}&quot; er Danmarks Statistiks angivelse af, at pasningstypen ikke findes. </>}
        </p>
      )}
      <p className="mt-2 text-sm text-muted">Kommunale og selvejende tilbud. Private institutioner er ikke med.</p>
      <SourceLine source={SOURCES.RES88} />
    </Block>
  );
}

function LandBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const line = result.lines.find((l) => l.kind === "grundskyld");
  return (
    <Block id="h-grundskyld" title="Grundskyld" testid="block-grundskyld" A={A} B={B}>
      {line ? (
        <TaxRow line={{ ...line, label: "For en ny køber, vejledende", detail: undefined }} A={A} B={B} scale={maxAbs(result.lines)} />
      ) : (
        <RateRow label="Grundskyldspromille" series="GRUND" A={A} B={B} />
      )}
      <p className="mt-3 text-sm text-muted">
        {line ? "Promillen ganget med 80 % af grundværdien." : "Skriv en grundværdi for at se beløbet for en ny køber."} Stigningsbegrænsning og
        skatterabat for nuværende ejere er ikke med. Det rigtige beløb for en bestemt bolig står på forskudsopgørelsen.{" "}
        <Link href="/metode#grundskyld" className="underline">
          Mere om grundskyld
        </Link>
      </p>
      <SourceLine source={SOURCES.PSKAT} extra="Samme promille som EJDSK2." />
    </Block>
  );
}

const RATIO_ROWS = [
  { code: "1" as const, label: "Dagpleje", care: "F47" as CareCode },
  { code: "2" as const, label: "Daginstitution 0-2 år", care: "F03" as CareCode },
  { code: "3" as const, label: "Daginstitution 3-5 år", care: "F50" as CareCode },
];

/** A published 0,0 where RES88 says the care type does not exist: show the cell, muted, with the reason. */
export function RatioCell({ area, code, care }: { area: Area; code: "1" | "2" | "3"; care: CareCode }) {
  const v = area.ratio[code];
  const zeroNoCare = v === 0 && area.care[care] === null;
  if (zeroNoCare)
    return (
      <>
        <span aria-hidden="true">–</span>
        <span className="block text-sm font-normal text-warn">{MISSING_CARE}</span>
        <span className="block text-sm font-normal text-muted">
          DST: <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" />
        </span>
      </>
    );
  return <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" missing={NOT_PUBLISHED} />;
}

function RatioBlock({ A, B }: { A: Area; B: Area }) {
  const zeros = RATIO_ROWS.flatMap((r) => [A, B].filter((x) => x.ratio[r.code] === 0).map((x) => x.care[r.care]));
  const anyZero = zeros.length > 0;
  const allNoCare = zeros.every((c) => c === null);
  return (
    <Block id="h-normering" title="Normering: børn pr. voksen" testid="block-normering" A={A} B={B}>
      <p className="mb-3 text-sm text-muted">Et lavere tal betyder flere voksne pr. barn. Indgår ikke i summen.</p>
      {RATIO_ROWS.map((r) => (
        <PairRow key={r.code} label={r.label} A={A} B={B} a={<RatioCell area={A} code={r.code} care={r.care} />} b={<RatioCell area={B} code={r.code} care={r.care} />} />
      ))}
      {anyZero && (
        <p className="mt-3 text-sm text-muted">
          0,0 er det tal, Danmarks Statistik offentliggør.{allNoCare ? " Ifølge taksttabellen RES88 findes pasningstypen ikke i kommunen." : ""}
        </p>
      )}
      <SourceLine source={SOURCES.BOERN8} extra="Opgjort i den kommune, hvor institutionen ligger." />
    </Block>
  );
}
