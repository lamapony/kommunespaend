"use client";

import { groupKr, krInvalidShown, parseKrInput } from "@/lib/format";

/** Shown under a kroner field whose text is not a Danish amount. The amount is then left out, never re-read. */
export function krInvalidText(value: string, example: string) {
  // A minus in front (after an optional "kr."/"DKK") is a negative amount; a dash elsewhere is just unreadable.
  const negative = /^\s*(kr\.?|dkk)?\s*[-−]/i.test(value);
  return `${negative ? "Beløbet kan ikke være negativt." : "Det kan ikke læses som et beløb."} Skriv fx\u00a0${example}. Det er ikke regnet med.`;
}

/**
 * A kroner input. `touched` turns on after blur or paste; see krInvalidShown for when the message shows. Valid amounts are regrouped on blur ("520000" → "520.000"); invalid text stays as typed and gets
 * an amber message, with aria-invalid and aria-describedby, until it is fixed.
 * Enter is the reader saying "done": the text is regrouped and checked at once. An amount hands over to `onEnter`
 * (the next field or the answer). Unreadable text shows its message and keeps focus, so it can be fixed; an empty
 * field keeps focus too, since there is nothing to show yet.
 */
export function KrField({
  id,
  value,
  onChange,
  placeholder,
  describedBy,
  touched,
  setTouched,
  onEnter,
  enterKeyHint = "done",
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  describedBy?: string;
  touched: boolean;
  setTouched: (t: boolean) => void;
  onEnter?: () => void;
  enterKeyHint?: "done" | "next";
}) {
  const invalid = krInvalidShown(value, touched);
  const errId = `${id}-error`;
  return (
    <>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-describedby={[describedBy, invalid ? errId : null].filter(Boolean).join(" ") || undefined}
          aria-invalid={invalid || undefined}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          enterKeyHint={enterKeyHint}
          onPaste={() => setTouched(true)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !onEnter) return;
            e.preventDefault();
            setTouched(true);
            onChange(groupKr(e.currentTarget.value));
            if (parseKrInput(e.currentTarget.value).kind === "ok") onEnter();
          }}
          onBlur={(e) => {
            setTouched(true);
            onChange(groupKr(e.target.value));
          }}
          className={`num block min-h-12 w-full rounded-[10px] border bg-surface px-3 pr-12 text-base ${invalid ? "border-warn" : "border-line"}`}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted">
          kr.
        </span>
      </div>
      {invalid && (
        <p id={errId} data-testid="kr-invalid" className="border-l-4 border-warn pl-3 text-sm text-warn">
          {krInvalidText(value, placeholder.replace(/^fx /, ""))}
        </p>
      )}
    </>
  );
}
