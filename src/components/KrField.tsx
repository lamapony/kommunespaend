"use client";

import { groupKr, krInvalidShown } from "@/lib/format";

/** Shown under a kroner field whose text is not a Danish amount. The amount is then left out, never re-read. */
export function krInvalidText(value: string, example: string) {
  const negative = /[-−]/.test(value);
  return `${negative ? "Beløbet kan ikke være negativt." : "Det kan ikke læses som et beløb."} Skriv fx\u00a0${example}. Det er ikke regnet med.`;
}

/**
 * A kroner input. `touched` turns on after blur or paste; see krInvalidShown for when the message shows. Valid amounts are regrouped on blur ("520000" → "520.000"); invalid text stays as typed and gets
 * an amber message, with aria-invalid and aria-describedby, until it is fixed.
 */
export function KrField({
  id,
  value,
  onChange,
  placeholder,
  describedBy,
  touched,
  setTouched,
  onFocusChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  describedBy?: string;
  touched: boolean;
  setTouched: (t: boolean) => void;
  /** Told when the field gains or loses focus, so hints about the amount wait until the person is done typing. */
  onFocusChange?: (focused: boolean) => void;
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
          onPaste={() => setTouched(true)}
          onFocus={() => onFocusChange?.(true)}
          onBlur={(e) => {
            onFocusChange?.(false);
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
