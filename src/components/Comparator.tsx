"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { KOMMUNER, SOURCES, byCode, type Area, type CareCode } from "@/lib/data";
import { barScale, CARE_TYPES, compare, lunchFor, rowDiff, shownDiff, type CareType, type Comparison, type Household, type Line } from "@/lib/model";
import { dateDa, kr, krInvalidShown, MISSING_CARE, NOT_PUBLISHED, parseKr, LUNCH_INCLUDED_SHORT } from "@/lib/format";
import { pairQuery, readPair } from "@/lib/url-state";
import { KommuneCombobox } from "./KommuneCombobox";
import { Fig } from "./Figure";
import { SourceLine } from "./SourceLine";
import { Info2027 } from "./Info2027";
import { KrField } from "./KrField";
import { BTN_PRIMARY, BTN_SECONDARY } from "./ui";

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
  // Per kroner field (income 1, income 2, land): has it been left or pasted into? Only then is bad input flagged.
  const [touched, setTouched] = useState([false, false, false]);
  const touch = (i: number) => (t: boolean) => setTouched((xs) => xs.map((x, j) => (j === i ? t : x)));

  // Kommune choice from the URL (?a=&b=) after hydration. Nothing else is read from or written to the URL.
  // A link with only one kommune, or the same kommune twice, gets a different second kommune; a query that named
  // anything is rewritten to the pair actually shown, so a shared address always says what is on screen.
  useEffect(() => {
    const search = window.location.search;
    const p = readPair(search);
    const a = p.a ?? initialA;
    let b = p.b ?? (a === initialB ? initialA : initialB);
    if (b === a) b = a === initialA ? initialB : initialA;
    setCodeA(a);
    setCodeB(b);
    const q = pairQuery(a, b);
    if (search && search !== q) window.history.replaceState(null, "", `${window.location.pathname}${q}`);
  }, [initialA, initialB]);

  function setPair(a: string, b: string) {
    setCodeA(a);
    setCodeB(b);
    window.history.replaceState(null, "", `${window.location.pathname}${pairQuery(a, b)}`);
  }
  // Picking the kommune already on the other side swaps the two, so the pair is never one kommune twice.
  const pickA = (c: string) => setPair(c, c === codeB ? codeA : codeB);
  const pickB = (c: string) => setPair(c === codeA ? codeB : codeA, c);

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
  // Kroner fields whose text is not an amount: left out of the sum and named in the total panel.
  const invalidFields = [
    ...incomes.slice(0, adults).map((v, i) => ({ v, t: touched[i], name: `Voksen ${i + 1}: ${advanced ? "indkomsten" : "lønnen"}` })),
    { v: land, t: touched[2], name: "Grundværdien" },
  ]
    .filter((f) => krInvalidShown(f.v, f.t))
    .map((f) => f.name);

  // Wide screens: the form column sticks while the results scroll. When the form is taller than the window it first
  // scrolls with the page until its bottom is in view, then sticks there, so no control is ever out of reach.
  const formRef = useRef<HTMLFormElement>(null);
  const [stickyTop, setStickyTop] = useState(24);
  useEffect(() => {
    const el = formRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // The bottom stays 96 px above the window edge: clear of the fixed answer bar (about 72 px) plus a gap.
    const update = () => setStickyTop(Math.min(24, window.innerHeight - el.offsetHeight - 96));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  // The names come back as a fixed bar over the top of the screen while a result block (the answer or the evidence)
  // is under it and the pair panel has scrolled away, so the two columns of every row stay named. Fixed, not sticky,
  // so showing it never moves the page; the pair panel itself is the names header at the top.
  const pairRef = useRef<HTMLElement>(null);
  const evidenceRef = useRef<HTMLDivElement>(null);
  const [namesShown, setNamesShown] = useState(false);
  useEffect(() => {
    const pair = pairRef.current;
    const total = document.getElementById("total");
    const evidence = evidenceRef.current;
    if (!pair || !total || !evidence || typeof IntersectionObserver === "undefined") return;
    const under = new Map<Element, boolean>();
    let pairVisible = true;
    const sync = () => setNamesShown(!pairVisible && [...under.values()].some(Boolean));
    // A result element counts while it crosses the top tenth of the viewport, where the bar sits.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) under.set(e.target, e.isIntersecting);
        sync();
      },
      { rootMargin: "0px 0px -90% 0px", threshold: 0 },
    );
    const pio = new IntersectionObserver(([e]) => {
      pairVisible = e.isIntersecting;
      sync();
    });
    io.observe(total);
    io.observe(evidence);
    pio.observe(pair);
    return () => {
      io.disconnect();
      pio.disconnect();
    };
  }, []);

  // No jump under a tap or a keystroke. In one column (below lg) the answer panel sits above the household form, so a
  // change that grows or shrinks it (the first amount, a new breakdown row, an added child) would push the control the
  // person is using up or down. The control's position is taken before the update and restored after it. Browsers
  // with native scroll anchoring usually leave nothing to restore; the sticky two-column layout never needs it.
  // A control that disappears (a child's "Fjern") falls back to the grundværdi field, which is always below it.
  const anchor = useRef<{ el: Element; top: number; fallback: Element | null; fallbackTop: number } | null>(null);
  const remember = (e: React.SyntheticEvent) => {
    const el = e.target as Element;
    if (!formRef.current || getComputedStyle(formRef.current).position === "sticky") return;
    const fallback = document.getElementById("land");
    anchor.current = { el, top: el.getBoundingClientRect().top, fallback, fallbackTop: fallback?.getBoundingClientRect().top ?? 0 };
    // Discrete events render synchronously; anything later is not caused by this event.
    requestAnimationFrame(() => (anchor.current = null));
  };
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    if (!a) return;
    const [el, top] = a.el.isConnected ? [a.el, a.top] : [a.fallback, a.fallbackTop];
    if (!el?.isConnected) return;
    const d = el.getBoundingClientRect().top - top;
    if (Math.abs(d) >= 1) window.scrollBy(0, d);
  });

  const incomeLabel = advanced ? "skattepligtig indkomst om året" : "løn før skat om året";

  // Result column on wide screens: columns 6-12. Phones: one column in DOM order (pair, answer, household, evidence).
  const RESULT_COL = "lg:col-span-7 lg:col-start-6";
  return (
    // DOM order is the phone reading order: the pair, the answer, the household, the evidence. From lg the household
    // takes the left column (sticky) and the pair, answer and evidence stack on the right, so the answer is always
    // directly under the two kommuner it compares, and changing one of them updates the sentence in view.
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:gap-x-8">
      <section ref={pairRef} aria-labelledby="h-kommuner" data-testid="pair" className={`rounded-2xl bg-surface p-4 shadow-panel sm:p-6 lg:row-start-1 ${RESULT_COL}`}>
        {/* "Byt om" ends the heading row: it acts on both fields, so it belongs to neither. */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h2 id="h-kommuner" className="text-lg font-semibold">
            To kommuner
          </h2>
          <button
            type="button"
            onClick={() => setPair(codeB, codeA)}
            aria-label="Byt om på kommune A og B"
            className={`gap-2 ${BTN_SECONDARY}`}
          >
            <span aria-hidden="true">⇄</span> Byt om
          </button>
        </div>
        {/* The same two columns as every row below (panel padding, 12 px gap): the pair is the column head. */}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
          <KommuneCombobox label="Kommune A" tone="a" options={OPTIONS} value={codeA} onChange={pickA} compact />
          <KommuneCombobox label="Kommune B" tone="b" options={OPTIONS} value={codeB} onChange={pickB} compact />
        </div>
      </section>

      <div className={`lg:row-start-2 ${RESULT_COL}`}>
        <TotalPanel result={result} A={A} B={B} invalidFields={invalidFields} />
      </div>

      <form
        ref={formRef}
        style={{ top: stickyTop }}
        className="space-y-6 lg:sticky lg:col-span-5 lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:self-start"
        onSubmit={(e) => e.preventDefault()}
        onChangeCapture={remember}
        onClickCapture={remember}
        aria-label="Jeres husstand"
      >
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
                  data-selected={adults === n || undefined}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] px-4 text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${adults === n ? "bg-ink font-semibold text-surface" : "text-ink"}`}
                >
                  <input type="radio" name="adults" className="sr-only" checked={adults === n} onChange={() => setAdults(n)} />
                  {n === 1 ? "1 voksen" : "2 voksne"}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-4">
            {/* From 768 px (one column, wide fields) the two adults sit side by side; the narrow form column from 1024 px stacks them. */}
            <div className="space-y-4 md:grid md:grid-cols-2 md:gap-x-6 md:space-y-0 lg:block lg:space-y-4">
            {Array.from({ length: adults }, (_, i) => (
              <div key={i} className="space-y-2">
                <label htmlFor={`income-${i}`} className="block text-sm font-semibold">
                  Voksen {i + 1}: {incomeLabel}
                </label>
                <KrField
                  id={`income-${i}`}
                  placeholder={advanced ? "fx 380.000" : "fx 480.000"}
                  value={incomes[i]}
                  onChange={(v) => setIncomes((xs) => xs.map((x, j) => (j === i ? v : x)))}
                  touched={touched[i]}
                  setTouched={touch(i)}
                />
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={church[i]}
                    onChange={(e) => setChurch((xs) => xs.map((x, j) => (j === i ? e.target.checked : x)))}
                    className="size-5 accent-[var(--ka)]"
                  />
                  Voksen {i + 1} er medlem af folkekirken
                </label>
              </div>
            ))}
            </div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-muted">
              <input type="checkbox" checked={advanced} onChange={(e) => setAdvanced(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--ka)]" />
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
                      className="block min-h-12 w-full rounded-[10px] border border-field bg-surface px-3 text-base"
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
                    onClick={() => {
                      setChildren((xs) => xs.filter((_, j) => j !== i));
                      // Focus stays in the list: the next child's "Fjern" (now at this place), else the one above, else "Tilføj barn".
                      requestAnimationFrame(() =>
                        (
                          document.querySelector<HTMLElement>(`[aria-label="Fjern barn ${i + 1}"]`) ??
                          document.querySelector<HTMLElement>(`[aria-label="Fjern barn ${i}"]`) ??
                          document.getElementById("add-child")
                        )?.focus(),
                      );
                    }}
                    className={`min-h-12 min-w-12 justify-center ${BTN_SECONDARY}`}
                    aria-label={`Fjern barn ${i + 1}`}
                  >
                    Fjern
                  </button>
                </li>
              ))}
            </ul>
            {children.length < MAX_CHILDREN && (
              <button
                id="add-child"
                type="button"
                onClick={() => {
                  const n = children.length;
                  setChildren((xs) => [...xs, "vuggestue"]);
                  // The new child's select is where the next choice is made.
                  requestAnimationFrame(() => document.getElementById(`child-${n}`)?.focus());
                }}
                className={`mt-3 ${BTN_SECONDARY}`}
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
            <KrField id="land" describedBy="land-hint" placeholder="fx 1.500.000" value={land} onChange={setLand} touched={touched[2]} setTouched={touch(2)} />
          </div>
        </section>
      </form>

      {/* The evidence in two groups, so the reader sees what the number is made of: the blocks that add up to the
          answer (white panels), then the context that is not in it (outlined on paper). Fixed order, never re-sorted
          by the result, so typing never moves a block. */}
      <div ref={evidenceRef} className={`mt-4 space-y-10 lg:row-start-3 ${RESULT_COL}`}>
        <section aria-labelledby="h-i-summen" className="space-y-6">
          <GroupHeading
            id="h-i-summen"
            title="Tallene bag summen"
            sub={result.lines.some((l) => l.inTotal) ? "Hver linje med begge kommuners tal og forskellen." : "Satser og takster i de to kommuner. Skriv jeres husstand, så bliver de til kroner."}
          />
          <TaxBlock result={result} A={A} B={B} advanced={advanced} churchMembers={church.slice(0, adults).flatMap((c, i) => (c && (parseKr(incomes[i]) ?? 0) > 0 ? [i + 1] : []))}
            churchNoIncome={church.slice(0, adults).flatMap((c, i) => (c && !((parseKr(incomes[i]) ?? 0) > 0) ? [i + 1] : []))} />
          <CareBlock result={result} A={A} B={B} />
          <LandBlock result={result} A={A} B={B} />
        </section>
        <section aria-labelledby="h-uden-for" className="space-y-6">
          <GroupHeading id="h-uden-for" title="Uden for summen" sub="Indgår ikke i forskellen: normeringen og lovforslaget om billigere pasning fra 2027." />
          <RatioBlock A={A} B={B} />
          <Info2027 />
        </section>
      </div>
      <NamesBar A={A} B={B} show={namesShown} />
      <PhoneTotalBar result={result} A={A} B={B} incomplete={invalidFields.length > 0 || result.excluded.length > 0} />
    </div>
  );
}

/** The tables the answer panel draws on: PSKAT for skat and grundskyld (and the empty-state kommuneskat sentence),
 * RES88 when a child's care is in the sum. */
function usedTables(result: Comparison): ("PSKAT" | "RES88")[] {
  const kinds = new Set(result.lines.filter((l) => l.inTotal).map((l) => l.kind));
  const res88 = kinds.has("pasning") || kinds.has("frokost");
  const pskat = kinds.has("kommuneskat") || kinds.has("kirkeskat") || kinds.has("grundskyld") || !res88;
  return [pskat ? ("PSKAT" as const) : null, res88 ? ("RES88" as const) : null].filter((x): x is "PSKAT" | "RES88" => !!x);
}

/** The breakdown is shown when it lists two or more rows and at least one of them is in the sum. */
function breakdownShown(result: Comparison) {
  const listed = result.lines.filter((l) => l.kind !== "frokost");
  return listed.length >= 2 && listed.some((l) => l.inTotal);
}

/** Why a row whose figure is missing is out of the sum, in the words the row itself uses. */
function missingReason(l: Line, A: Area, B: Area) {
  if (l.kind === "pasning") {
    if (l.a.status === "missing" && l.b.status === "missing") return `Hverken ${A.name} eller ${B.name} har ${careName(l.series)}.`;
    return `${l.a.status === "missing" ? A.name : B.name} har ikke ${careName(l.series)}.`;
  }
  return `Tallet mangler for ${[l.a.kr === null ? A.name : null, l.b.kr === null ? B.name : null].filter(Boolean).join(" og ")}.`;
}

/** What the sum is made of, from the lines that are in it: "Skat og pasning", "Pasning", ... */
function inSum(result: Comparison) {
  const kinds = new Set(result.lines.filter((l) => l.inTotal).map((l) => l.kind));
  const parts = [
    kinds.has("kommuneskat") || kinds.has("kirkeskat") ? "skat" : null,
    kinds.has("pasning") ? "pasning" : null,
    kinds.has("grundskyld") ? "grundskyld" : null,
  ].filter((x): x is string => !!x);
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} og ${parts[parts.length - 1]}` : parts[0] ?? "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The answer in one sentence. Used by the total panel and the phone bar. */
function answer(result: Comparison, A: Area, B: Area) {
  if (!result.lines.some((l) => l.inTotal)) return null;
  if (Math.round(result.total) === 0) return { cheaper: null, amount: 0 };
  return { cheaper: result.total < 0 ? A : B, tone: result.total < 0 ? ("a" as const) : ("b" as const), amount: Math.abs(result.total) };
}

/**
 * When something the household typed is not in the sum (a missing figure, an unlike child, an unreadable field), the
 * headline says what the amount covers: "i skat og grundskyld". The one number a person takes away then never claims
 * more than was compared.
 */
function scopeOf(result: Comparison, incomplete: boolean) {
  return incomplete ? ` i ${inSum(result).toLowerCase()}` : "";
}

/** The answer as words: "<Cheaper> er <amount> billigere om året[ i ...]". */
function AnswerSentence({ ans, scope, amountTestId }: { ans: NonNullable<ReturnType<typeof answer>>; scope: string; amountTestId?: string }) {
  if (ans.amount === 0) return <>Samme beløb i begge kommuner{scope}</>;
  return (
    <>
      <span className={`font-semibold ${ans.tone === "a" ? "text-ka" : "text-kb"}`}>{ans.cheaper!.name}</span> er{" "}
      <span className="num font-semibold whitespace-nowrap" data-testid={amountTestId}>
        {kr(ans.amount)}
      </span>{" "}
      billigere om året{scope}
    </>
  );
}

/**
 * The two kommune names, back over the top of the screen once the pair panel has scrolled away and a result block is
 * under the top edge. Built on the page grid (same container, result column, panel padding and 12 px gap), so its
 * teal and plum halves sit exactly over the two columns of every row. Hidden (not removed) when not needed.
 */
function NamesBar({ A, B, show }: { A: Area; B: Area; show: boolean }) {
  return (
    <div aria-hidden="true" data-testid="names" hidden={!show} className="pointer-events-none fixed inset-x-0 top-0 z-20">
      {/* Only the result column gets the paper backing, so on wide screens the household column is never covered. */}
      <div className="mx-auto grid max-w-6xl lg:grid-cols-12 lg:gap-x-8 lg:px-6">
        <div className="grid grid-cols-2 gap-3 bg-paper px-8 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-sm font-semibold sm:px-12 lg:col-span-7 lg:col-start-6 lg:px-6">
          {[
            [A, "bg-ka", "border-ka"],
            [B, "bg-kb", "border-kb"],
          ].map(([area, bg, border], i) => (
            <span key={i} className={`flex min-w-0 items-center gap-2 border-b-4 pb-1.5 ${border as string}`}>
              <span data-mark className={`inline-block size-3 shrink-0 rounded-[3px] ${bg as string}`} />
              {/* The only column key while scrolling: long names wrap (at the hyphen) instead of being cut. */}
              <span className="min-w-0 leading-tight [overflow-wrap:break-word] max-[399px]:text-xs">{(area as Area).name}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function TotalPanel({ result, A, B, invalidFields }: { result: Comparison; A: Area; B: Area; invalidFields: string[] }) {
  const ans = answer(result, A, B);
  const missingIn = (l: Line) => [l.a.kr === null ? A.name : null, l.b.kr === null ? B.name : null].filter(Boolean).join(" og ");
  // A lunch line left out while its care line is compared: say that only the takst is in the sum for that child.
  const lunchOnly = result.excluded.filter((l) => l.kind === "frokost" && result.lines.find((x) => x.id === l.id.replace("-frokost", "-pasning"))?.inTotal);
  // A child whose takster do not price the same thing (lunch included vs lunch rate not published): told per child.
  const unlike = result.lines.filter((l) => l.unlike);
  const unlikeIds = new Set(unlike.map((l) => l.id));
  // Whole lines left out (a care type with its lunch counts once); lunch-only and unlike gaps are told per child below.
  // When the breakdown is shown it lists every left-out row with its reason, so the note below does not repeat them
  // (one amber block per left-out row in the panel; the row's own sentence below carries the missing cell).
  const listed = breakdownShown(result);
  // Each left-out line once (a care line and its lunch line count as one), with the reason its own row gives.
  const excludedIds = listed
    ? []
    : [
        ...new Set(
          result.excluded
            .filter((l) => !lunchOnly.includes(l))
            .map((l) => l.id.replace(/-frokost$/, "-pasning"))
            .filter((id) => !unlikeIds.has(id)),
        ),
      ];
  const excludedLines = excludedIds.map((id) => result.lines.find((l) => l.id === id)!).filter(Boolean);
  const excluded = excludedLines.length;
  const hasChildren = result.lines.some((l) => l.kind === "pasning");
  // An amount that is 0 kr. on every line in both kommuner (an income under the personfradrag): say why it is equal.
  const summed = result.lines.filter((l) => l.inTotal);
  const allZero = summed.length > 0 && summed.every((l) => (l.kind === "kommuneskat" || l.kind === "kirkeskat") && l.a.kr === 0 && l.b.kr === 0);
  const unlikeNoted = listed ? [] : unlike;
  const scope = scopeOf(result, invalidFields.length > 0 || result.excluded.length > 0);
  return (
    <section
      id="total"
      aria-labelledby="h-total"
      data-testid="total"
      className="scroll-mt-16 rounded-2xl bg-surface p-4 shadow-panel sm:p-6"
    >
      <h2 id="h-total" className="mb-1 text-sm font-semibold text-muted">
        Forskel om året
      </h2>
      {/* Order: the claim, how it is built, what each kommune comes to, then what the sum covers and leaves out. */}
      <div aria-live="polite" id="total-answer">
        {!ans ? (
          <>
            <EmptyLead A={A} B={B} />
            <p className="mt-2 text-base">
              {hasChildren
                ? "Skriv jeres løn eller en grundværdi, så regner vi forskellen ud i kroner."
                : "Skriv jeres løn, tilføj et barn eller en grundværdi, så regner vi forskellen ud i kroner."}
            </p>
            <a
              href="#income-0"
              onClick={(e) => {
                const field = document.getElementById("income-0");
                if (!field) return;
                e.preventDefault();
                field.focus();
              }}
              className={`mt-3 ${BTN_PRIMARY}`}
            >
              Skriv jeres løn
            </a>
          </>
        ) : (
          <>
            <p className="mt-2 text-xl font-semibold text-balance sm:text-2xl" data-testid="total-sentence">
              <AnswerSentence ans={ans} scope={scope} amountTestId="total-diff" />
            </p>
            {/* What the amount covers, right under the claim: the qualifier the answer depends on (care before tilskud). */}
            <p className="mt-1 text-base text-muted" data-testid="total-parts">
              {ans.amount === 0 && allZero ? "Under personfradraget betaler man ingen kommuneskat. " : ""}
              {inSum(result)} i alt for jeres husstand
              {result.lines.some((l) => l.kind === "pasning" && l.inTotal) ? ", pasning til fuld takst før tilskud" : ""}. Vejledende.
            </p>
          </>
        )}
      </div>
      {ans && <Breakdown result={result} A={A} B={B} />}
      {ans && ans.amount !== 0 && (
        // What each kommune comes to, in the same two columns (and colour rules) as every row below.
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <p className="border-l-2 border-ka pl-2">
            <span className="block text-muted">I alt i {A.name}</span>
            <span className="num text-sm font-semibold" data-testid="total-a">{kr(result.totalA)}</span>
          </p>
          <p className="border-l-2 border-kb pl-2">
            <span className="block text-muted">I alt i {B.name}</span>
            <span className="num text-sm font-semibold" data-testid="total-b">{kr(result.totalB)}</span>
          </p>
        </div>
      )}
      <div aria-live="polite">
        {invalidFields.length > 0 && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="invalid-note">
            {invalidFields.map((n) => (
              <span key={n} className="block">
                {n} kan ikke læses og er ikke regnet med.
              </span>
            ))}
          </p>
        )}
        {excluded + lunchOnly.length + unlikeNoted.length > 0 && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="excluded-note">
            {excludedLines.map((l) => (
              <span key={l.id} className="block">
                {l.label.replace(": ", ", ")}: ikke med i summen. {missingReason(l, A, B)}
              </span>
            ))}
            {lunchOnly.map((l) => (
              <span key={l.id} className="block">
                {l.label.replace(": frokost", "")}: kun taksten er med, fordi {lunchRate(l)} for {missingIn(l)} ikke er offentliggjort.
              </span>
            ))}
            {(listed ? [] : unlikeGroups(result, A, B)).map(([reason, kids]) => (
              <span key={reason} className="block">
                {kids.length === 1 ? kids[0] : `${kids.slice(0, -1).join(", ")} og ${kids[kids.length - 1].replace("Barn ", "")}`}: ikke med i
                summen. {reason}
              </span>
            ))}
          </p>
        )}
      </div>
      {/* The answer carries its own source cue: which tables it is computed from, how fresh they are, and the method. */}
      <p className="mt-4 border-t border-line pt-3 text-xs text-muted" data-testid="total-source">
        {ans ? "Regnet ud fra" : "Kilde:"} Danmarks Statistik,{" "}
        {usedTables(result)
          .map((t) => `${SOURCES[t].table} ${SOURCES[t].period} (opdateret ${dateDa(SOURCES[t].updated)})`)
          .join(" og ")}
        .{" "}
        <Link href="/metode" className="underline">
          Sådan regner vi
        </Link>
      </p>
    </section>
  );
}

/**
 * Before anything is typed, the one thing the published rates already settle for any income: which kommune has the
 * lower kommuneskat. Words only (the rates themselves sit in the Skat block with their source line), so the first
 * screen says where the pair differs instead of only asking for input.
 */
function EmptyLead({ A, B }: { A: Area; B: Area }) {
  const [a, b] = [A.tax.KOM, B.tax.KOM];
  if (a === null || b === null) return null;
  return (
    <p className="mt-2 text-lg font-semibold text-balance" data-testid="empty-lead">
      {a === b ? (
        "Kommuneskatten er den samme i begge kommuner."
      ) : (
        <>
          Kommuneskatten er lavere i <span className={a < b ? "text-ka" : "text-kb"}>{(a < b ? A : B).name}</span> end i {(a < b ? B : A).name}.
        </>
      )}
    </p>
  );
}

/**
 * "Barn 1: vuggestue" as two deliberate lines in a narrow cell: "Barn 1", then a small "vuggestue". A row left out of
 * the sum says so on that second line, amber with the 4 px rule, at the label's x (its amount cells stay empty).
 */
function RowLabel({ label, out, reason, href }: { label: string; out?: boolean; reason?: string; href: string }) {
  const [head, tail] = label.split(": ");
  // The row's name links to its evidence below (figures, bar, source), so the audit path is one tap from the sum.
  const name = (text: string) => (
    <a href={href} className="text-ink underline decoration-muted underline-offset-4 hover:decoration-ink">
      {text}
    </a>
  );
  if (out)
    return (
      <>
        {name(tail ? head : label)}
        <span className="mt-0.5 block border-l-4 border-warn pl-3 text-xs text-warn">
          {tail ? `${tail}: ` : ""}ikke med i summen{reason ? `. ${reason}` : ""}
        </span>
      </>
    );
  if (!tail) return name(label);
  return (
    <>
      {name(head)}
      <span className="block text-xs text-muted">{tail}</span>
    </>
  );
}

/**
 * Where the yearly difference comes from: one line per row the household asked about (the same figures as the rows
 * below), each amount in the column of the kommune where that line is cheaper, so both columns add up and the net is
 * their difference. A row left out of the sum is listed too, in amber, so the table accounts for everything typed.
 * Shown when two or more rows are listed. From 640 px the two amount columns are the halves of the panel, the same
 * grid as the names header, the "I alt" pair and every row below.
 */
function Breakdown({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const listed = result.lines.filter((l) => l.kind !== "frokost");
  const rows = listed.map((l) => ({
    l,
    diff: l.inTotal ? Math.round(shownDiff(result, l) as number) : null,
    onlyTakst: l.inTotal && l.kind === "pasning" && !!lunchFor(result, l) && !lunchFor(result, l)!.inTotal,
  }));
  if (!breakdownShown(result)) return null;
  // Why each left-out row is out, said once here; a row out for the same reason as the one above refers to it.
  const reasons = rows.map(({ l, diff }, i) => {
    if (diff !== null) return undefined;
    if (l.unlike) {
      const prev = rows.slice(0, i).reverse().find((r) => r.diff === null);
      // The full reason, with the unpublished cell, is the child's own sentence under Pasning; here only its gist.
      const reason = unlikeReason(lunchFor(result, l)!, A, B);
      return prev?.l.unlike && unlikeReason(lunchFor(result, prev.l)!, A, B) === reason
        ? "Af samme grund."
        : "Taksterne dækker ikke det samme (frokost), se Pasning.";
    }
    return missingReason(l, A, B);
  });
  const sumA = rows.reduce((s, r) => s + (r.diff !== null && r.diff < 0 ? -r.diff : 0), 0);
  const sumB = rows.reduce((s, r) => s + (r.diff !== null && r.diff > 0 ? r.diff : 0), 0);
  const net = Math.round(result.total);
  const same = <span className="text-muted">samme</span>;
  const amount = (d: number, side: "a" | "b") => (d === 0 ? same : (side === "a" ? d < 0 : d > 0) ? kr(Math.abs(d)) : "");
  // Half-panel columns from 640 px: label + A amount fill the teal half (ending 6 px before the centre, half the row
  // gap), the B amount fills the plum half.
  const aCell = "num py-2 pl-1 text-right whitespace-nowrap min-[360px]:pl-2 sm:pr-1.5";
  const bCell = "num py-2 pl-1 text-right whitespace-nowrap min-[360px]:pl-2 sm:pl-1.5";
  return (
    <table className="mt-5 w-full border-collapse text-left text-sm sm:table-fixed" data-testid="breakdown">
      <caption className="mb-2 text-left text-sm font-semibold">Hvor forskellen kommer fra</caption>
      <colgroup>
        {/* Below 640 px the browser sizes the columns to their content, so names and amounts never break mid-word. */}
        <col className="sm:w-[28%]" />
        <col className="sm:w-[22%]" />
        <col className="sm:w-1/2" />
      </colgroup>
      <thead>
        <tr className="align-bottom text-muted">
          <td />
          <th scope="col" className="pb-1.5 pl-2 text-right font-normal sm:pr-1.5">
            Billigere i <span className="block font-semibold text-xs text-ka sm:text-sm">{A.name}</span>
          </th>
          <th scope="col" className="pb-1.5 pl-2 text-right font-normal sm:pl-1.5">
            Billigere i <span className="block font-semibold text-xs text-kb sm:text-sm">{B.name}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ l, diff, onlyTakst }, i) => (
          <tr key={l.id} className="border-t border-line align-top" data-testid={diff === null ? "breakdown-out" : "breakdown-row"}>
            {/* A left-out row spans the table, so its amber line does not wrap in the narrow label column. */}
            <th scope="row" colSpan={diff === null ? 3 : undefined} className="py-2 pr-2 font-normal">
              <RowLabel label={l.label} out={diff === null} reason={reasons[i]} href={`#row-${l.id}`} />
              {onlyTakst ? <span className="block text-xs text-muted">kun takst</span> : null}
            </th>
            {diff === null ? null : (
              <>
                <td className={aCell}>{amount(diff, "a")}</td>
                <td className={bCell}>{amount(diff, "b")}</td>
              </>
            )}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t border-line">
          <th scope="row" className="py-2 pr-2 font-normal">
            I alt billigere
          </th>
          <td className={aCell} data-testid="breakdown-sum-a">{sumA ? kr(sumA) : ""}</td>
          <td className={bCell} data-testid="breakdown-sum-b">{sumB ? kr(sumB) : ""}</td>
        </tr>
        <tr className="border-t-2 border-ink text-base font-semibold" data-testid="breakdown-net">
          <th scope="row" className="py-2 pr-2 font-semibold">
            Forskel
          </th>
          <td className={`${aCell} text-ka`}>{net < 0 ? kr(-net) : net === 0 ? same : ""}</td>
          <td className={`${bCell} text-kb`}>{net > 0 ? kr(net) : net === 0 ? same : ""}</td>
        </tr>
      </tfoot>
    </table>
  );
}

/** The answer stays in view at the bottom of the screen while the total panel is scrolled away. */
function PhoneTotalBar({ result, A, B, incomplete }: { result: Comparison; A: Area; B: Area; incomplete: boolean }) {
  const ans = answer(result, A, B);
  const [panelVisible, setPanelVisible] = useState(true);
  useEffect(() => {
    // Watches the answer itself (sentence or prompt), not the whole panel: while only the breakdown's foot is on
    // screen the reader cannot see the answer, so the bar takes over. The top 56 px are under the names bar.
    const el = document.getElementById("total-answer");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPanelVisible(e.isIntersecting), { threshold: 0, rootMargin: "-56px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (panelVisible) return null;
  // Before there is an answer, phones (where the result is below the form) learn where it will appear.
  if (!ans)
    return (
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-panel lg:hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <a
            href="#income-0"
            data-testid="phone-prompt"
            onClick={(e) => {
              const field = document.getElementById("income-0");
              if (!field) return;
              e.preventDefault();
              field.focus();
            }}
            className="flex min-h-11 items-center justify-between gap-3 text-sm text-muted no-underline"
          >
            <span>
              {result.lines.some((l) => l.kind === "pasning") ? "Skriv jeres løn, så ser du forskellen her." : "Skriv jeres løn eller tilføj et barn, så ser du forskellen her."}
            </span>
            <span className="inline-flex min-h-11 shrink-0 items-center rounded-[10px] bg-ink px-3 font-semibold text-surface forced-colors:border forced-colors:border-[CanvasText]">Skriv løn</span>
          </a>
        </div>
      </div>
    );
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-panel">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Two lines at most at 375 px: the balanced sentence (with its scope when something is left out of the sum) beside
          "Se summen", with the amber "Ikke alt er med" stacked over it when the sum is incomplete. */}
      <a href="#total" data-testid="phone-total" className="grid min-h-11 grid-cols-[1fr_auto] items-center gap-3 text-base text-ink no-underline max-[359px]:text-sm">
        <span className="text-balance">
          <AnswerSentence ans={ans} scope={scopeOf(result, incomplete)} />
        </span>
        <span className="text-right text-sm">
          {incomplete && <span className="mb-0.5 block border-l-4 border-warn pl-3 text-left text-warn">Ikke alt er med</span>}
          <span className="block text-muted underline">Se summen</span>
        </span>
      </a>
      </div>
    </div>
  );
}

/** A result block. Titles match the kommune page: "<Topic> <year>", with what is measured as a small line under it. */
function Block({
  id,
  title,
  sub,
  children,
  testid,
  aside = false,
}: {
  id: string;
  title: string;
  sub?: string;
  children: React.ReactNode;
  testid: string;
  /** Outside the sum: outlined on paper instead of a white panel, so it never reads as part of the number. */
  aside?: boolean;
  A?: Area;
  B?: Area;
}) {
  return (
    <section
      aria-labelledby={id}
      data-testid={testid}
      className={`rounded-2xl p-4 sm:p-6 ${aside ? "border border-line bg-paper" : "bg-surface shadow-panel"}`}
    >
      <h3 id={id} className={`${sub ? "" : "mb-3 "}text-lg font-semibold sm:text-xl`}>
        {title}
      </h3>
      {/* One muted line under the title: what is measured and how to read it (never two stacked muted lines). */}
      {sub ? <p className="mb-3 text-sm text-muted">{sub}</p> : null}
      {children}
    </section>
  );
}

/** A group of result blocks: a 2 px ink rule over the title, so groups read as chapters, not as one more panel. */
function GroupHeading({ id, title, sub }: { id: string; title: string; sub: string }) {
  return (
    <div className="border-t-2 border-ink pt-3">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      <p className="text-sm text-muted">{sub}</p>
    </div>
  );
}

/** Children left out for the same reason are named once: "Barn 1 og 2: ikke med i summen. <reason>". */
function unlikeGroups(result: Comparison, A: Area, B: Area): [string, string[]][] {
  const groups = new Map<string, string[]>();
  for (const l of result.lines.filter((x) => x.unlike)) {
    const reason = unlikeReason(lunchFor(result, l)!, A, B);
    groups.set(reason, [...(groups.get(reason) ?? []), l.label.split(":")[0]]);
  }
  return [...groups];
}

/** Why a child's takster cannot be compared: lunch is in one takst, and the other kommune's lunch rate is unknown. */
function unlikeReason(lunch: Line, A: Area, B: Area) {
  const [incl, unpub] = lunch.a.status === "included" ? [A, B] : [B, A];
  return `I ${incl.name} er frokost med i taksten, men frokosttaksten for ${unpub.name} er ikke offentliggjort, så taksterne dækker ikke det samme.`;
}

/**
 * The one amber sentence for a child that is not compared. The unpublished lunch cell is rendered as its audited figure
 * inside the sentence ("... er ikke offentliggjort ..."), so the row needs no second missing-data note.
 */
function UnlikeSentence({ lunch, A, B, lead, sameReasonAbove }: { lunch: Line; A: Area; B: Area; lead: string; sameReasonAbove: boolean }) {
  const unpub = lunch.a.status === "included" ? B : A;
  const fig = <Fig table="RES88" area={unpub.code} series={lunch.series} value={null} format="kr" missing={NOT_PUBLISHED} className="lowercase" />;
  if (sameReasonAbove)
    return (
      <>
        {lead}: frokosttaksten for {unpub.name} er {fig}.
      </>
    );
  const [pre, post] = unlikeReason(lunch, A, B).split("ikke offentliggjort");
  return (
    <>
      {lead}: {pre}
      {fig}
      {post}
    </>
  );
}

/** Signed difference bar: grows from the centre towards the cheaper kommune, in that kommune's colour. */
/** `qualifier` says what is compared when it is not the full price, e.g. "kun takst" when lunch is left out. */
function DiffBar({ diff, scale, A, B, qualifier }: { diff: number; scale: number; A: Area; B: Area; qualifier?: string }) {
  const width = `${Math.min(50, (Math.abs(diff) / scale) * 50)}%`;
  const cheaperA = diff < 0;
  const same = Math.round(diff) === 0;
  return (
    <div className="mt-3">
      <div className="relative h-3 rounded-full bg-paper" aria-hidden="true" data-testid="bar-track" data-mark="track">
        {!same && <span data-testid="bar" data-mark className={`absolute inset-y-0 ${cheaperA ? "right-1/2 rounded-l-full bg-ka" : "left-1/2 rounded-r-full bg-kb"}`} style={{ width }} />}
        <span data-mark className="absolute -inset-y-1.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-ink" />
      </div>
      <p className="mt-1.5 text-base text-ink" data-testid="bar-text">
        {same ? (
          "Samme beløb"
        ) : (
          <>
            {cheaperA ? A.name : B.name} er <span className="num font-semibold whitespace-nowrap">{kr(Math.abs(diff))}</span> billigere
          </>
        )}
        {qualifier ? <span className="text-sm text-muted"> ({qualifier})</span> : null}
      </p>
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
  aNote,
  bNote,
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
  /** Under the column, after its kommune rule ends (e.g. an amber missing-cell line), so rules never nest. */
  aNote?: React.ReactNode;
  bNote?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div id={id ? `row-${id}` : undefined} data-testid={id ? "line" : undefined} data-line={id} className="scroll-mt-16 border-t border-line py-3 first:border-t-0 first:pt-0">
      <h4 className="text-sm font-semibold">
        {label}
        {detail ? <span className="font-normal text-muted"> ({detail})</span> : null}
      </h4>
      <div className="mt-1 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
        {[
          ["a", A, a, aSub, aNote, "border-ka"],
          ["b", B, b, bSub, bNote, "border-kb"],
        ].map(([sideKey, area, main, sub, note, border]) => (
          // Keyed by side, not kommune code: the same kommune may be picked twice.
          <div key={sideKey as string}>
            {main == null ? (
              // No figure to show (a published 0,0 for a care type that does not exist): only the amber note, so the
              // kommune rule and the missing-data rule never nest.
              <span className="sr-only">{(area as Area).name}: </span>
            ) : (
              <div className={`border-l-2 pl-2 ${border as string}`}>
                <span className="sr-only">{(area as Area).name}: </span>
                <span className="block text-lg font-semibold">{main as React.ReactNode}</span>
                {sub ? <span className="block text-sm text-muted">{sub as React.ReactNode}</span> : null}
              </div>
            )}
            {note ? <span className={`${main == null ? "" : "mt-1.5 "}block border-l-4 border-warn pl-3 text-sm text-warn`}>{note as React.ReactNode}</span> : null}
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
  // Before anything is typed the rate rows have no bar; the direction is still said in words, never left to the reader.
  const [va, vb] = [A.tax[series], B.tax[series]];
  const say = va === null || vb === null ? null : va === vb ? "Samme sats" : `Lavere i ${va < vb ? A.name : B.name}`;
  return (
    <PairRow label={label} A={A} B={B} a={fig(A)} b={fig(B)}>
      {say ? <p className="mt-1.5 text-sm text-ink" data-testid="rate-text">{say}</p> : null}
    </PairRow>
  );
}

function TaxBlock({
  result,
  A,
  B,
  advanced,
  churchMembers,
  churchNoIncome,
}: {
  result: Comparison;
  A: Area;
  B: Area;
  advanced: boolean;
  churchMembers: number[];
  churchNoIncome: number[];
}) {
  const lines = result.lines
    .filter((l) => l.kind === "kommuneskat" || l.kind === "kirkeskat")
    .map((l) => (l.kind === "kirkeskat" ? { ...l, detail: `voksen ${churchMembers.join(" og ")}` } : l));
  const scale = barScale([result]);
  return (
    <Block id="h-skat" title={`Skat ${SOURCES.PSKAT.period}`} sub="Kommuneskat og kirkeskat: satsen og beløbet om året for jeres husstand." testid="block-skat" A={A} B={B}>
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
          {!lines.some((l) => l.kind === "kirkeskat") && (
            <p className="text-sm text-muted">
              {churchNoIncome.length
                ? `Kirkeskat er ikke med: voksen ${churchNoIncome.join(" og ")} har ingen indkomst skrevet.`
                : "Ingen voksne er medlem af folkekirken, så kirkeskat er ikke med."}
            </p>
          )}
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

/**
 * One side of a care row, built from the model's lines so the figures add up to the bar and the total.
 * - Lunch compared on both sides: main = takst + frokost, sub = the published cells ("takst X" / "+ frokost Y").
 * - Lunch adds nothing here (included in the takst, or left out because one side does not publish it): main = the
 *   published takst itself, sub = only the lunch cell ("inkl. frokost", "frokost Y ikke med", "frokost ikke
 *   offentliggjort"), so the same amount is not printed twice.
 * - Care type missing on the other side (no comparison): main = what this kommune charges, takst + frokost.
 */
function careCells(care: Line, lunch: Line | undefined, side: "a" | "b", area: Area) {
  // Not compared (lunch in one takst, unknown in the other): the figures stay, but smaller and muted, so they do not
  // read as a verdict next to each other.
  const muted = care.unlike ? " text-base font-normal text-muted" : "";
  const code = care.series as CareCode;
  const c = care[side];
  if (c.kr === null)
    return { main: <Fig table="RES88" area={area.code} series={code} value={null} format="kr" missing={MISSING_CARE} />, sub: undefined, note: undefined };
  const takst = <Fig table="RES88" area={area.code} series={code} value={c.input} format="kr" />;
  if (!lunch) return { main: takst, sub: undefined, note: undefined };
  const l = lunch[side];
  const lunchCode = lunch.series;
  const lunchCounted = lunch.inTotal || (care.diff === null && l.kr !== null);
  const added = lunchCounted ? (l.kr as number) : 0;
  const lunchFig =
    l.input === null ? (
      <Fig table="RES88" area={area.code} series={lunchCode} value={null} format="kr" missing={NOT_PUBLISHED} className="lowercase whitespace-nowrap" />
    ) : l.input === 0 ? (
      <Fig table="RES88" area={area.code} series={lunchCode} value={0} format="lunchShort" />
    ) : (
      <Fig table="RES88" area={area.code} series={lunchCode} value={l.input} format="kr" />
    );
  const lunchLine = (
    <span className="block">
      {l.input === 0 ? null : added ? "+ frokost " : "frokost "}
      {lunchFig}
      {!lunchCounted && l.input !== null && l.input !== 0 ? " ikke med" : null}
    </span>
  );
  if (!added)
    return {
      main: (
        <span className={`num whitespace-nowrap${muted}`} data-computed={care.id}>
          {takst}
        </span>
      ),
      // Both columns say what the figure is ("takst"), so a takst over "frokost ikke offentliggjort" never reads as
      // a lunch price; the missing lunch rate gets the one missing-data look (amber, 4 px rule) as the column's note.
      sub:
        l.input === 0 ? (
          <span className="block">takst, {lunchFig}</span>
        ) : l.input === null ? (
          <span className="block">takst</span>
        ) : (
          <>
            <span className="block">takst</span>
            {lunchLine}
          </>
        ),
      // In a row that is not compared (lunch in one takst, unknown in the other) the missing lunch cell is part of the
      // row's one amber sentence instead, so each child has a single missing-data block.
      note: l.input === null && !care.unlike ? <>frokost {lunchFig}</> : undefined,
    };
  // Two short lines that never break mid-phrase at 375 px: the takst, then the lunch cell.
  return {
    main: (
      <span className={`num whitespace-nowrap${muted}`} data-computed={care.id}>
        {kr(c.kr + added)}
      </span>
    ),
    sub: (
      <>
        <span className="block whitespace-nowrap">takst {takst}</span>
        {lunchLine}
      </>
    ),
    note: undefined,
  };
}

/** One child (or one care type in the empty state): care rate plus lunch where the kommune charges it separately. */
function ChildRow({
  care,
  lunch,
  A,
  B,
  scale,
  label = care.label,
  detail = care.detail,
  preview = false,
  sameReasonAbove = false,
}: {
  care: Line;
  lunch?: Line;
  A: Area;
  B: Area;
  scale: number;
  label?: string;
  detail?: string;
  /** Empty-state row: not part of the total, no data-line id. */
  preview?: boolean;
  /** The row above was left out for the same reason: refer to it instead of repeating the sentence. */
  sameReasonAbove?: boolean;
}) {
  const ca = careCells(care, lunch, "a", A);
  const cb = careCells(care, lunch, "b", B);
  const lunchOut = !!lunch && !lunch.inTotal;
  const diff = rowDiff(care, lunch) ?? 0;
  return (
    <PairRow
      id={preview ? undefined : care.id}
      label={label}
      detail={detail}
      A={A}
      B={B}
      a={ca.main}
      b={cb.main}
      aSub={ca.sub}
      bSub={cb.sub}
      aNote={ca.note}
      bNote={cb.note}
    >
      {care.unlike && lunch ? (
        <Excluded>
          <UnlikeSentence lunch={lunch} A={A} B={B} lead={preview ? "Kan ikke sammenlignes" : "Ikke med i summen"} sameReasonAbove={sameReasonAbove} />
        </Excluded>
      ) : care.diff === null ? (
        <Excluded>
          {care.a.status === "missing" && care.b.status === "missing"
            ? `${preview ? "Kan ikke sammenlignes: " : "Ikke med i summen: "}Hverken ${A.name} eller ${B.name} har ${careName(care.series)}.`
            : `${preview ? "Kan ikke sammenlignes" : "Ikke med i summen"}: ${care.a.status === "missing" ? A.name : B.name} har ikke ${careName(care.series)}.`}
        </Excluded>
      ) : (
        <>
          <DiffBar diff={diff} scale={scale} A={A} B={B} qualifier={lunchOut ? "kun takst" : undefined} />
          {lunchOut && (
            <Excluded>
              Kun taksten sammenlignes, fordi {lunchRate(lunch)} for{" "}
              {[lunch.a.kr === null ? A.name : null, lunch.b.kr === null ? B.name : null].filter(Boolean).join(" og ")} ikke er offentliggjort.
            </Excluded>
          )}
        </>
      )}
    </PairRow>
  );
}

const CARE_ROWS: { label: string; detail: string; type: CareType }[] = [
  { label: "Dagpleje", detail: "0-2 år, inkl. frokost", type: "dagpleje" },
  { label: "Vuggestue", detail: "0-2 år", type: "vuggestue" },
  { label: "Børnehave", detail: "3-5 år", type: "boernehave" },
  { label: "SFO", detail: "6-9 år", type: "sfo" },
];

/** "frokosttaksten", or "frokosttaksterne" when neither kommune publishes it. */
const lunchRate = (lunch: Line) => (lunch.a.kr === null && lunch.b.kr === null ? "frokosttaksterne" : "frokosttaksten");

/** "dagpleje", "vuggestue", "børnehave", "SFO": the care type in running text. */
const careName = (series: string) => {
  const label = CARE_TYPES.find((t) => t.code === series)?.label ?? "denne pasningstype";
  return label === "SFO" ? label : label.toLowerCase();
};

/** For each row: was the row above left out as lunch-unlike for the same reason? */
const sameAsAbove = (rows: { care: Line; lunch?: Line }[], A: Area, B: Area) =>
  rows.map(({ care, lunch }, i) => {
    const prev = rows[i - 1];
    return !!(care.unlike && lunch && prev?.care.unlike && prev.lunch && unlikeReason(prev.lunch, A, B) === unlikeReason(lunch, A, B));
  });

/** The care and lunch lines for one child. */
const childLines = (c: Comparison, care: Line) => ({ care, lunch: lunchFor(c, care) });

function CareBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const cares = result.lines.filter((l) => l.kind === "pasning");
  // Empty state: each care type is run through the same model as a one-child household, so the preview row, its
  // bar and the total a person gets after adding that child always agree.
  const preview = useMemo(
    () =>
      CARE_ROWS.map((r) => {
        const c = compare(A, B, { incomeKind: "gross", adults: [], children: [r.type], landValue: null });
        return { r, c, ...childLines(c, c.lines[0]) };
      }),
    [A, B],
  );
  const rows = cares.length ? cares.map((l) => childLines(result, l)) : preview;
  const shownCodes = rows.flatMap(({ care, lunch }) => [care.series, lunch?.series]);
  const anyLunchZero = shownCodes.some((c) => (c === "F58" || c === "F59") && (A.care[c] === 0 || B.care[c] === 0));
  // "Findes ikke i kommunen" is only used for a missing care type, not for a missing lunch rate.
  const anyMissing = rows.some(({ care }) => care.a.status === "missing" || care.b.status === "missing");
  // Bars are scaled from the differences the rows show (takst + frokost), not from the individual model lines.
  const previewScale = barScale(preview.map((p) => p.c));
  const same = sameAsAbove(rows, A, B);
  return (
    <Block id="h-pasning" title={`Pasning ${SOURCES.RES88.period}`} sub="Forældrebetaling om året: fuld takst pr. barn før søskendetilskud og fripladstilskud, pr. 1. januar." testid="block-pasning" A={A} B={B}>
      {cares.length === 0 ? (
        <>
          <p className="mb-3 text-sm">Tilføj et barn i formularen for at regne pasning med i summen.</p>
          {preview.map(({ r, care, lunch }, i) => (
            <ChildRow
              key={r.type}
              care={care}
              lunch={lunch}
              A={A}
              B={B}
              scale={previewScale}
              label={r.label}
              detail={r.detail}
              preview
              sameReasonAbove={same[i]}
            />
          ))}
        </>
      ) : (
        rows.map(({ care, lunch }, i) => (
          <ChildRow key={care.id} care={care} lunch={lunch} A={A} B={B} scale={barScale([result])} sameReasonAbove={same[i]} />
        ))
      )}
      {(anyLunchZero || anyMissing) && (
        <p className="mt-3 text-sm text-muted">
          {anyLunchZero && <>&quot;{LUNCH_INCLUDED_SHORT}&quot; betyder, at frokost er med i den almindelige takst. </>}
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
    <Block id="h-grundskyld" title={`Grundskyld ${SOURCES.PSKAT.period}`} sub="Skat af grundens værdi om året, vejledende for en ny køber." testid="block-grundskyld" A={A} B={B}>
      {line ? (
        <TaxRow line={{ ...line, label: "For en ny køber, vejledende", detail: undefined }} A={A} B={B} scale={barScale([result])} />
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

/**
 * One side of a normering row. A published 0,0 where RES88 says the care type does not exist has no figure line: it
 * is the column's amber note ("Findes ikke i kommunen. Danmarks Statistik viser 0,0."), the same look as everywhere.
 */
function ratioCells(area: Area, code: "1" | "2" | "3", care: CareCode) {
  const v = area.ratio[code];
  if (v === 0 && area.care[care] === null)
    return {
      main: null,
      note: (
        <>
          {MISSING_CARE}. Danmarks Statistik viser <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" />.
        </>
      ),
    };
  return { main: <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" missing={NOT_PUBLISHED} />, note: undefined };
}

function RatioBlock({ A, B }: { A: Area; B: Area }) {
  // RES88 (pasning) says a care type does not exist, yet BOERN8 (normering) has a ratio: the tables are different years.
  const yearNotes = RATIO_ROWS.flatMap((r) =>
    [A, B].filter((x) => x.care[r.care] === null && (x.ratio[r.code] ?? 0) > 0).map((x) => `${x.name} (${careName(r.care)})`),
  );
  const zeros = RATIO_ROWS.flatMap((r) => [A, B].filter((x) => x.ratio[r.code] === 0).map((x) => x.care[r.care]));
  const anyZero = zeros.length > 0;
  const allNoCare = zeros.every((c) => c === null);
  return (
    <Block id="h-normering" title={`Normering ${SOURCES.BOERN8.period}`} sub="Børn pr. voksen. Et lavere tal betyder flere voksne pr. barn." testid="block-normering" A={A} B={B} aside>
      {RATIO_ROWS.map((r) => {
        const [a, b] = [ratioCells(A, r.code, r.care), ratioCells(B, r.code, r.care)];
        // Direction in words, like the difference bars: which kommune has fewer children per adult (no bar: not in the sum).
        const [va, vb] = [A.ratio[r.code], B.ratio[r.code]];
        const say = a.main && b.main && va !== null && vb !== null && va > 0 && vb > 0
          ? va === vb ? "Samme antal børn pr. voksen" : `${va < vb ? A.name : B.name} har færre børn pr. voksen`
          : null;
        return (
          <PairRow key={r.code} label={r.label} A={A} B={B} a={a.main} b={b.main} aNote={a.note} bNote={b.note}>
            {say ? <p className="mt-1.5 text-sm text-ink" data-testid="ratio-text">{say}</p> : null}
          </PairRow>
        );
      })}
      {/* A 0,0 where RES88 says the care type does not exist is explained in its cell; any other 0,0 is noted here. */}
      {anyZero && !allNoCare && <p className="mt-3 text-sm text-muted">0,0 er det tal, Danmarks Statistik offentliggør.</p>}
      {yearNotes.length > 0 && (
        <p className="mt-3 text-sm text-muted" data-testid="year-note">
          {SOURCES.RES88.period !== SOURCES.BOERN8.period
            ? `Taksterne for ${SOURCES.RES88.period} viser ingen tilbud for ${yearNotes.join(" og ")}; normeringen er fra ${SOURCES.BOERN8.period}.`
            : `Taksttabellen RES88 viser ingen tilbud for ${yearNotes.join(" og ")}, men normeringstabellen BOERN8 har et tal.`}
        </p>
      )}
      <SourceLine source={SOURCES.BOERN8} extra="Opgjort i den kommune, hvor institutionen ligger." />
    </Block>
  );
}
