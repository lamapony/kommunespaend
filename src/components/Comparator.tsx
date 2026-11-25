"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { KOMMUNER, SOURCES, byCode, type Area, type CareCode } from "@/lib/data";
import { barScale, CARE_TYPES, compare, lunchFor, rowDiff, type CareType, type Comparison, type Household, type Line } from "@/lib/model";
import { kr, krInvalidShown, MISSING_CARE, NOT_PUBLISHED, parseKr, LUNCH_INCLUDED_SHORT } from "@/lib/format";
import { pairQuery, readPair } from "@/lib/url-state";
import { GRUNDVAERDI_LOOKUP } from "@/lib/constants";
import { KommuneCombobox } from "./KommuneCombobox";
import { Fig } from "./Figure";
import { SourceLine } from "./SourceLine";
import { Info2027 } from "./Info2027";
import { KrField } from "./KrField";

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

  // Focus after adding or removing a child, so keyboard and screen reader users never land on <body> (the add button
  // disappears at MAX_CHILDREN, a remove button disappears with its row). Add: the new child's care type, the next
  // choice to make. Remove: the child now in that place, else the one above, else the add button.
  const childSelects = useRef<(HTMLSelectElement | null)[]>([]);
  const addChildButton = useRef<HTMLButtonElement>(null);
  const focusAfterChildren = useRef<number | "add" | null>(null);
  useEffect(() => {
    const target = focusAfterChildren.current;
    focusAfterChildren.current = null;
    if (target === null) return;
    (target === "add" ? addChildButton.current : childSelects.current[target])?.focus();
  }, [children]);
  function addChild() {
    focusAfterChildren.current = children.length;
    setChildren((xs) => [...xs, "vuggestue"]);
  }
  function removeChild(i: number) {
    const left = children.length - 1;
    focusAfterChildren.current = left === 0 ? "add" : Math.min(i, left - 1);
    setChildren((xs) => xs.filter((_, j) => j !== i));
  }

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
  // Kroner fields whose text is not an amount: left out of the sum and named in the total panel.
  const invalidFields = [
    ...incomes.slice(0, adults).map((v, i) => ({ v, t: touched[i], name: `Voksen ${i + 1}: ${advanced ? "indkomsten" : "lønnen"}` })),
    { v: land, t: touched[2], name: "Grundværdien" },
  ]
    .filter((f) => krInvalidShown(f.v, f.t))
    .map((f) => f.name);
  // Which pay field has focus: the empty-pay note waits while the reader is in the empty field.
  const [payFocus, setPayFocus] = useState<number | null>(null);
  // Two adults, one pay typed and left, the other still empty: the empty one is counted as 0 kr., so the tax in the
  // sum is one adult's. Said in the total with one tap to the empty field, never while the reader is in that field.
  const emptyPay = (() => {
    if (adults !== 2) return null;
    const empty = [0, 1].filter((i) => incomes[i].trim() === "");
    if (empty.length !== 1) return null;
    const [e] = empty;
    const f = 1 - e;
    return touched[f] && (parseKr(incomes[f]) ?? 0) > 0 && payFocus !== e ? { empty: e, filled: f } : null;
  })();

  // Wide screens: the form column sticks while the results scroll. When the form is taller than the window it first
  // scrolls with the page until its bottom is in view, then sticks there, so no control is ever out of reach.
  const formRef = useRef<HTMLFormElement>(null);
  const [stickyTop, setStickyTop] = useState(24);
  useEffect(() => {
    const el = formRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => setStickyTop(Math.min(24, window.innerHeight - el.offsetHeight - 24));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  const incomeLabel = advanced ? "skattepligtig indkomst om året" : "løn før skat om året";

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
      <form
        ref={formRef}
        style={{ top: stickyTop }}
        className="space-y-6 lg:sticky lg:col-span-5 lg:self-start"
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
                <div className="space-y-2" onFocus={() => setPayFocus(i)} onBlur={() => setPayFocus(null)}>
                  <KrField
                    id={`income-${i}`}
                    placeholder={advanced ? "fx 380.000" : "fx 480.000"}
                    value={incomes[i]}
                    onChange={(v) => setIncomes((xs) => xs.map((x, j) => (j === i ? v : x)))}
                    touched={touched[i]}
                    setTouched={touch(i)}
                  />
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
                      ref={(el) => {
                        childSelects.current[i] = el;
                      }}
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
                    onClick={() => removeChild(i)}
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
                ref={addChildButton}
                type="button"
                onClick={addChild}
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
            {/* The sum is for a new buyer, who has no ejendomsvurdering of their own yet: say where any address's
                grundværdi is public. New tab, so the household typed here stays. */}
            <p id="land-hint" className="text-sm text-muted">
              Står på ejendomsvurderingen. Skal I købe, så søg adressen på{" "}
              <a href={GRUNDVAERDI_LOOKUP.url} className="underline" target="_blank" rel="noopener noreferrer" data-testid="land-lookup">
                Vurderingsportalen
              </a>{" "}
              og skift kortet til grundværdi. Bruges kun til grundskyld.
            </p>
            <KrField id="land" describedBy="land-hint" placeholder="fx 1.500.000" value={land} onChange={setLand} touched={touched[2]} setTouched={touch(2)} />
          </div>
        </section>
      </form>

      <div className="space-y-6 lg:col-span-7">
        <Names A={A} B={B} />
        <TotalPanel result={result} A={A} B={B} invalidFields={invalidFields} emptyPay={emptyPay} advanced={advanced} />
        <TaxBlock result={result} A={A} B={B} advanced={advanced} churchMembers={church.slice(0, adults).flatMap((c, i) => (c ? [i + 1] : []))} />
        <CareBlock result={result} A={A} B={B} />
        <LandBlock result={result} A={A} B={B} />
        <RatioBlock A={A} B={B} />
        <Info2027 />
      </div>
      <PhoneTotalBar result={result} A={A} B={B} incomplete={invalidFields.length > 0 || result.excluded.length > 0 || !!emptyPay} />
    </div>
  );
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
 * The two kommune names once, pinned above the result blocks while they scroll, lined up with the two columns of
 * every row (same horizontal padding and gap as the panels), so each row's teal and plum columns are always named.
 */
function Names({ A, B }: { A: Area; B: Area }) {
  return (
    <div className="sticky top-0 z-20 bg-paper/95 py-2 backdrop-blur" data-testid="names">
      <div className="grid grid-cols-2 gap-3 px-4 text-sm font-semibold sm:px-6">
        {[
          [A, "bg-ka", "border-ka"],
          [B, "bg-kb", "border-kb"],
        ].map(([area, bg, border], i) => (
          <span key={i} className={`flex min-w-0 items-center gap-2 border-b-4 pb-1.5 ${border as string}`}>
            <span aria-hidden="true" className={`inline-block h-3 w-3 shrink-0 rounded-[3px] ${bg as string}`} />
            <span className="truncate">{(area as Area).name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function TotalPanel({
  result,
  A,
  B,
  invalidFields,
  emptyPay,
  advanced,
}: {
  result: Comparison;
  A: Area;
  B: Area;
  invalidFields: string[];
  emptyPay: { empty: number; filled: number } | null;
  advanced: boolean;
}) {
  const ans = answer(result, A, B);
  const missingIn = (l: Line) => [l.a.kr === null ? A.name : null, l.b.kr === null ? B.name : null].filter(Boolean).join(" og ");
  // A lunch line left out while its care line is compared: say that only the takst is in the sum for that child.
  const lunchOnly = result.excluded.filter((l) => l.kind === "frokost" && result.lines.find((x) => x.id === l.id.replace("-frokost", "-pasning"))?.inTotal);
  // A child whose takster do not price the same thing (lunch included vs lunch rate not published): told per child.
  const unlike = result.lines.filter((l) => l.unlike);
  const unlikeIds = new Set(unlike.map((l) => l.id));
  // Whole lines left out (a care type with its lunch counts once); lunch-only and unlike gaps are told per child below.
  const excluded = new Set(
    result.excluded
      .filter((l) => !lunchOnly.includes(l))
      .map((l) => l.id.replace(/-frokost$/, "-pasning"))
      .filter((id) => !unlikeIds.has(id)),
  ).size;
  return (
    <section
      id="total"
      aria-labelledby="h-total"
      data-testid="total"
      className="scroll-mt-4 rounded-2xl bg-surface p-4 shadow-panel sm:p-6"
    >
      <h2 id="h-total" className="mb-1 text-sm font-semibold text-muted">
        Forskel om året
      </h2>
      <div aria-live="polite">
        {!ans ? (
          <p className="mt-2 text-base">Skriv jeres løn, tilføj et barn eller en grundværdi, så regner vi forskellen ud i kroner.</p>
        ) : ans.amount === 0 ? (
          <p className="mt-2 text-xl font-semibold">Samme beløb i begge kommuner</p>
        ) : (
          <>
            <p className="mt-2 text-xl font-semibold text-balance sm:text-2xl">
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
        {ans && (
          <p className="mt-3 text-sm text-muted" data-testid="total-parts">
            {inSum(result)} i alt for jeres husstand. Vejledende.
          </p>
        )}
        {invalidFields.length > 0 && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="invalid-note">
            {invalidFields.map((n) => (
              <span key={n} className="block">
                {n} kan ikke læses og er ikke regnet med.
              </span>
            ))}
          </p>
        )}
        {ans && emptyPay && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="empty-pay-note">
            {`Voksen ${emptyPay.empty + 1}: ingen ${advanced ? "indkomst" : "løn"} skrevet, så skatten i summen er kun for voksen ${emptyPay.filled + 1}. `}
            <a href={`#income-${emptyPay.empty}`} onClick={(e) => goToField(e, `income-${emptyPay.empty}`)} className="underline">
              Skriv {advanced ? "indkomsten" : "lønnen"} for voksen {emptyPay.empty + 1}
            </a>
            .
          </p>
        )}
        {excluded + lunchOnly.length + unlike.length > 0 && (
          <p className="mt-3 border-l-4 border-warn pl-3 text-sm text-warn" data-testid="excluded-note">
            {excluded > 0 && (
              <span className="block">
                {excluded === 1 ? "1 linje er" : `${excluded} linjer er`} ikke med i summen, fordi tallet mangler i den ene kommune.
              </span>
            )}
            {lunchOnly.map((l) => (
              <span key={l.id} className="block">
                {l.label.replace(": frokost", "")}: kun taksten er med, fordi {lunchRate(l)} for {missingIn(l)} ikke er offentliggjort.
              </span>
            ))}
            {unlikeGroups(result, A, B).map(([reason, kids]) => (
              <span key={reason} className="block">
                {kids.length === 1 ? kids[0] : `${kids.slice(0, -1).join(", ")} og ${kids[kids.length - 1].replace("Barn ", "")}`}: ikke med i
                summen. {reason}
              </span>
            ))}
          </p>
        )}
      </div>
      {/* Keyed by the pair: a new pair starts from "Kopiér link" again. Same kommune twice is not worth sharing. */}
      {A.code !== B.code && <ShareLink key={`${A.code}-${B.code}`} a={A.code} b={B.code} />}
    </section>
  );
}

/** One tap from a note in the total to the field it is about: focus it (the page scrolls it into view). */
function goToField(e: React.MouseEvent, id: string) {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLInputElement)) return;
  e.preventDefault();
  el.focus();
}

/** Copy text to the clipboard; falls back to a hidden textarea where the async API is missing or refused. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const back = document.activeElement as HTMLElement | null;
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    t.remove();
    back?.focus(); // the textarea took focus; give it back to the button
    return ok;
  }
}

/**
 * Share the pair: copies a link that holds only the two kommune codes (?a=&b=), never pay, children or land value.
 * Both labels and both notes sit in one grid cell each, so tapping never changes the panel's height.
 */
function ShareLink({ a, b }: { a: string; b: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  async function share() {
    const query = pairQuery(a, b);
    const url = `${window.location.origin}${window.location.pathname}${query}`;
    if (await copyText(url)) return setState("copied");
    // Copying is blocked (some in-app browsers): make sure the address bar holds the pair, and point there.
    window.history.replaceState(null, "", `${window.location.pathname}${query}`);
    setState("manual");
  }
  const stack = "[grid-area:1/1]";
  return (
    <div className="mt-4 border-t border-line pt-4" data-testid="share">
      <button
        type="button"
        onClick={share}
        className="inline-grid min-h-11 items-center rounded-[10px] border border-ink px-4 text-sm font-semibold text-ink hover:bg-paper"
      >
        <span className={`${stack} ${state === "copied" ? "invisible" : ""}`}>Kopiér link til sammenligningen</span>
        <span className={`${stack} ${state === "copied" ? "" : "invisible"}`}>
          <span aria-hidden="true">✓ </span>Linket er kopieret
        </span>
      </button>
      <p className="mt-2 grid text-sm text-muted">
        <span className={`${stack} ${state === "manual" ? "invisible" : ""}`}>Linket viser de to kommuner, ikke jeres løn, børn eller grundværdi.</span>
        <span className={`${stack} text-warn ${state === "manual" ? "" : "invisible"}`} data-testid="share-manual">
          Kopiering virker ikke her. Kopiér adressen fra adresselinjen. Den viser kun de to kommuner.
        </span>
      </p>
      <p role="status" className="sr-only">
        {state === "copied" ? "Linket er kopieret." : state === "manual" ? "Kopiering virker ikke her. Kopiér adressen fra adresselinjen." : ""}
      </p>
    </div>
  );
}

/** The answer stays in view at the bottom of the screen while the total panel is scrolled away. */
function PhoneTotalBar({ result, A, B, incomplete }: { result: Comparison; A: Area; B: Area; incomplete: boolean }) {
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
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-panel backdrop-blur">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <a href="#total" data-testid="phone-total" className="flex min-h-11 items-center justify-between gap-3 text-base text-ink no-underline">
        <span>
          {ans.amount === 0 ? (
            "Samme beløb i begge kommuner"
          ) : (
            <>
              <strong className={ans.tone === "a" ? "text-ka" : "text-kb"}>{ans.cheaper!.name}</strong> er{" "}
              <strong className="num whitespace-nowrap">{kr(ans.amount)}</strong> billigere om året
            </>
          )}
          {incomplete && <span className="block text-sm text-warn">Ikke alt er med i summen</span>}
        </span>
        <span className="shrink-0 self-end text-sm text-muted underline">Se summen</span>
      </a>
      </div>
    </div>
  );
}

function Block({ id, title, children, testid }: { id: string; title: string; children: React.ReactNode; testid: string; A?: Area; B?: Area }) {
  return (
    <section aria-labelledby={id} data-testid={testid} className="rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
      <h2 id={id} className="mb-3 text-lg font-semibold sm:text-xl">
        {title}
      </h2>
      {children}
    </section>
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

/** Signed difference bar: grows from the centre towards the cheaper kommune, in that kommune's colour. */
/** `qualifier` says what is compared when it is not the full price, e.g. "kun takst" when lunch is left out. */
function DiffBar({ diff, scale, A, B, qualifier }: { diff: number; scale: number; A: Area; B: Area; qualifier?: string }) {
  const width = `${Math.min(50, (Math.abs(diff) / scale) * 50)}%`;
  const cheaperA = diff < 0;
  const same = Math.round(diff) === 0;
  return (
    <div className="mt-3">
      <div className="relative h-3 rounded-full bg-paper" aria-hidden="true" data-testid="bar-track">
        {!same && <span data-testid="bar" className={`absolute inset-y-0 ${cheaperA ? "right-1/2 rounded-l-full bg-ka" : "left-1/2 rounded-r-full bg-kb"}`} style={{ width }} />}
        <span className="absolute -inset-y-1.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-ink" />
      </div>
      <p className="mt-1.5 text-sm text-ink" data-testid="bar-text">
        {same ? (
          "Samme beløb"
        ) : (
          <>
            {cheaperA ? A.name : B.name} er <span className="num font-semibold whitespace-nowrap">{kr(Math.abs(diff))}</span> billigere
          </>
        )}
        {qualifier ? <span className="text-muted"> ({qualifier})</span> : null}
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
      <h3 className="text-sm font-semibold">
        {label}
        {detail ? <span className="font-normal whitespace-nowrap text-muted"> ({detail})</span> : null}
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
  const scale = barScale([result]);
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

/**
 * One side of a care row, built from the model's lines so the figures add up to the bar and the total.
 * - Lunch compared on both sides: main = takst + frokost, sub = the published cells.
 * - Lunch missing on one side: only the takst is compared, on BOTH sides (main = takst); the lunch cell is
 *   shown underneath as "ikke med" or "ikke offentliggjort".
 * - Care type missing on the other side (no comparison): main = what this kommune charges, takst + frokost.
 */
function careCells(care: Line, lunch: Line | undefined, side: "a" | "b", area: Area) {
  // Not compared (lunch in one takst, unknown in the other): the figures stay, but muted, so they do not read as a
  // verdict next to each other.
  const muted = care.unlike ? " font-normal text-muted" : "";
  const code = care.series as CareCode;
  const c = care[side];
  if (c.kr === null) return { main: <Fig table="RES88" area={area.code} series={code} value={null} format="kr" missing={MISSING_CARE} />, sub: undefined };
  if (!lunch) return { main: <Fig table="RES88" area={area.code} series={code} value={c.input} format="kr" />, sub: undefined };
  const l = lunch[side];
  const lunchCode = lunch.series;
  const lunchCounted = lunch.inTotal || (care.diff === null && l.kr !== null);
  const amount = c.kr + (lunchCounted ? (l.kr as number) : 0);
  const lunchFig =
    l.input === null ? (
      <Fig table="RES88" area={area.code} series={lunchCode} value={null} format="kr" missing={NOT_PUBLISHED} className="lowercase whitespace-nowrap" />
    ) : l.input === 0 ? (
      <Fig table="RES88" area={area.code} series={lunchCode} value={0} format="lunchShort" />
    ) : (
      <Fig table="RES88" area={area.code} series={lunchCode} value={l.input} format="kr" />
    );
  // Two short lines that never break mid-phrase at 375 px: the takst, then the lunch cell.
  const sub = (
    <>
      <span className="block whitespace-nowrap">
        takst <Fig table="RES88" area={area.code} series={code} value={c.input} format="kr" />
      </span>
      <span className="block">
        {l.input === 0 ? null : lunchCounted ? "+ frokost " : "frokost "}
        {lunchFig}
        {!lunchCounted && l.input !== null && l.input !== 0 ? " ikke med" : null}
      </span>
    </>
  );
  return {
    main: (
      <span className={`num whitespace-nowrap${muted}`} data-computed={care.id}>
        {kr(amount)}
      </span>
    ),
    sub,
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
    <PairRow id={preview ? undefined : care.id} label={label} detail={detail} A={A} B={B} a={ca.main} b={cb.main} aSub={ca.sub} bSub={cb.sub}>
      {care.unlike && lunch ? (
        <Excluded>
          {preview ? "Kan ikke sammenlignes" : "Ikke med i summen"}
          {sameReasonAbove ? ", af samme grund som ovenfor." : `: ${unlikeReason(lunch, A, B)}`}
        </Excluded>
      ) : care.diff === null ? (
        <Excluded>
          {care.a.status === "missing" && care.b.status === "missing"
            ? `${preview ? "" : "Ikke med i summen: "}Hverken ${A.name} eller ${B.name} har ${careName(care.series)}.`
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
    <Block id="h-pasning" title="Pasning om året" testid="block-pasning" A={A} B={B}>
      <p className="mb-3 text-sm text-muted">Fuld takst pr. barn før søskendetilskud og fripladstilskud, pr. 1. januar.</p>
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
      <p className="mt-2 text-sm text-muted">
        Kommunale og selvejende tilbud. Private institutioner er ikke med.{" "}
        <Link href="/metode#pasning" className="underline">
          Mere om pasning
        </Link>
      </p>
      <SourceLine source={SOURCES.RES88} />
    </Block>
  );
}

function LandBlock({ result, A, B }: { result: Comparison; A: Area; B: Area }) {
  const line = result.lines.find((l) => l.kind === "grundskyld");
  return (
    <Block id="h-grundskyld" title="Grundskyld" testid="block-grundskyld" A={A} B={B}>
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

/** A published 0,0 where RES88 says the care type does not exist: show the cell, muted, with the reason. */
export function RatioCell({ area, code, care }: { area: Area; code: "1" | "2" | "3"; care: CareCode }) {
  const v = area.ratio[code];
  const zeroNoCare = v === 0 && area.care[care] === null;
  if (zeroNoCare)
    return (
      <span className="block border-l-4 border-warn pl-2 text-sm font-normal text-warn">
        {MISSING_CARE}. Danmarks Statistik viser <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" />.
      </span>
    );
  return <Fig table="BOERN8" area={area.code} series={code} value={v} format="ratio" missing={NOT_PUBLISHED} />;
}

function RatioBlock({ A, B }: { A: Area; B: Area }) {
  const zeros = RATIO_ROWS.flatMap((r) => [A, B].filter((x) => x.ratio[r.code] === 0).map((x) => x.care[r.care]));
  const anyZero = zeros.length > 0;
  const allNoCare = zeros.every((c) => c === null);
  return (
    <Block id="h-normering" title="Normering: børn pr. voksen" testid="block-normering" A={A} B={B}>
      <p className="mb-3 text-sm text-muted">
        Et lavere tal betyder flere voksne pr. barn. Indgår ikke i summen.{" "}
        <Link href="/metode#normering" className="underline">
          Mere om normering
        </Link>
      </p>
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
