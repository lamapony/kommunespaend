"use client";

import { useLayoutEffect, useRef } from "react";
import { groupKr, krInvalidReason, krInvalidShown, parseKrInput } from "@/lib/format";

/** Shown under a kroner field whose text is not a Danish amount. The amount is then left out, never re-read. */
export function krInvalidText(value: string, example: string) {
  const reason = krInvalidReason(value);
  const what = reason === "negative" ? "Beløbet kan ikke være negativt." : reason === "large" ? "Beløbet er for stort." : "Det kan ikke læses som et beløb.";
  return `${what} Skriv fx\u00a0${example}. Det er ikke regnet med.`;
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
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  describedBy?: string;
  touched: boolean;
  setTouched: (t: boolean) => void;
}) {
  const invalid = krInvalidShown(value, touched);
  const errId = `${id}-error`;
  // A half-typed amount ("500.0") is flagged once the field is left. The message must not push the next control away
  // under the tap that left the field, so it waits for that tap's click (or a moment, for Tab), and the control then in
  // use keeps its screen position when the message appears above it.
  const anchor = useRef<{ el: Element; top: number } | null>(null);
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    if (!a || !a.el.isConnected) return;
    const d = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(d) >= 1) window.scrollBy(0, d);
  });
  const touchLater = () => {
    let done = false;
    const finish = (e?: Event) => {
      if (done) return;
      done = true;
      document.removeEventListener("click", finish, true);
      clearTimeout(timer);
      // After the tap's own update has rendered (e.g. "Tilføj barn"), anchor on what was tapped, else on the focus.
      setTimeout(() => {
        const target = e?.target instanceof Element && e.target.isConnected ? e.target : null;
        const active = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
        const el = target ?? active;
        if (el && el.id !== id) anchor.current = { el, top: el.getBoundingClientRect().top };
        setTouched(true);
      }, 0);
    };
    document.addEventListener("click", finish, true);
    const timer = setTimeout(finish, 700);
  };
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
          onBlur={(e) => {
            onChange(groupKr(e.target.value));
            if (touched || parseKrInput(e.target.value).kind !== "invalid") setTouched(true);
            else touchLater();
          }}
          className={`num block min-h-12 w-full rounded-[10px] border bg-surface px-3 pr-12 text-base ${invalid ? "border-warn" : "border-field"}`}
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
