"use client";

// ARIA 1.2 combobox with a listbox popup: type-ahead filter, arrow keys, Enter to pick, Escape to close.
// The input always shows the chosen kommune when not editing.
import { useId, useMemo, useRef, useState } from "react";

type Option = { code: string; name: string };

/**
 * Lower case without diacritics, for matching only. Also lets "o" and "oe" find "ø", "a" and "aa" find "å" and "aa",
 * and treats a hyphen, a space or any other separator alike ("Høje Taastrup" finds "Høje-Taastrup").
 * Applied to both the typed text and the names, so a rule can only widen a match, never change a name.
 */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/oe/g, "o")
    .replace(/aa/g, "a")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Other names people type for a kommune, by kommune code: the English name an international uses and the common
 * short form. Only names in wide use; a town inside a kommune is not an alias (it would pick a kommune for the reader).
 */
export const ALIASES: Record<string, string[]> = {
  "101": ["Copenhagen", "Kbh"],
  "217": ["Elsinore"],
};

/**
 * The typed text, folded, without a trailing "Kommune" (or the start of it, while typing) or "Municipality", and
 * without the genitive s before it: "Københavns Kommune" and "Gentofte Kom" find their kommune. Every rule only
 * shortens the text, so it can only widen the list (no kommune name has a second word that starts with "k").
 */
function foldQuery(query: string) {
  const f = fold(query);
  const m = f.match(/^(.+) (k(o(m(m(u(n(en?)?)?)?)?)?)?|municipality)$/);
  return m ? m[1].replace(/s$/, "") : f;
}

/** The alias a folded query starts, unless it starts the kommune's own name. */
function aliasMatch(o: Option, q: string): string | null {
  if (!q || fold(o.name).startsWith(q)) return null;
  return (ALIASES[o.code] ?? []).find((a) => fold(a).startsWith(q)) ?? null;
}

/** Names first, then aliases, then names that contain the text, each group in the list's own order. */
export function filterOptions(options: Option[], query: string): Option[] {
  const q = foldQuery(query);
  if (!q) return options;
  const starts = options.filter((o) => fold(o.name).startsWith(q));
  const alias = options.filter((o) => aliasMatch(o, q));
  const contains = options.filter((o) => !starts.includes(o) && !alias.includes(o) && fold(o.name).includes(q));
  return [...starts, ...alias, ...contains];
}

/** The alias the typed text matched, shown next to the name in the list so the match explains itself. */
export function aliasFor(o: Option, query: string): string | null {
  return aliasMatch(o, foldQuery(query));
}

export function KommuneCombobox({
  label,
  options,
  value,
  onChange,
  tone,
}: {
  label: string;
  options: Option[];
  value: string | null;
  onChange: (code: string) => void;
  tone: "a" | "b";
}) {
  const id = useId();
  const listId = `${id}-list`;
  const selected = options.find((o) => o.code === value) ?? null;
  const [query, setQuery] = useState<string | null>(null); // null = not editing
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => filterOptions(options, query ?? ""), [options, query]);
  const shown = query ?? selected?.name ?? "";

  function pick(o: Option) {
    onChange(o.code);
    setQuery(null);
    setOpen(false);
  }

  function move(delta: number) {
    if (!open) setOpen(true);
    const next = Math.max(0, Math.min(results.length - 1, active + delta));
    setActive(next);
    listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(open ? 1 : 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      if (open && results[active]) {
        e.preventDefault();
        pick(results[active]);
      }
    } else if (e.key === "Escape") {
      if (open) e.preventDefault();
      setOpen(false);
      setQuery(null);
    } else if (e.key === "Tab" && open && query && results[active]) {
      pick(results[active]);
    }
  }

  const ring = tone === "a" ? "border-ka" : "border-kb";
  const swatch = tone === "a" ? "bg-ka" : "bg-kb";

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink">
        <span aria-hidden="true" className={`inline-block h-3 w-3 rounded-[3px] ${swatch}`} />
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${id}-opt-${results[active].code}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Skriv et kommunenavn"
        value={shown}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={(e) => e.currentTarget.select()}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false);
          setQuery(null);
        }}
        onKeyDown={onKeyDown}
        className={`block min-h-12 w-full rounded-[10px] border-2 bg-surface px-3 text-base font-semibold text-ink placeholder:font-normal placeholder:text-muted ${ring}`}
      />
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!open}
        className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-[10px] border border-line bg-surface py-1 shadow-panel"
      >
        {results.length === 0 ? (
          <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-sm text-muted">
            Ingen kommune hedder sådan. Skriv kommunens navn, ikke en by i kommunen.
          </li>
        ) : (
          results.map((o, i) => {
            const alias = query ? aliasFor(o, query) : null;
            return (
              <li
                key={o.code}
                id={`${id}-opt-${o.code}`}
                data-index={i}
                role="option"
                aria-selected={o.code === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                onMouseMove={() => setActive(i)}
                className={`flex min-h-11 cursor-pointer items-center px-3 text-base ${i === active ? (tone === "a" ? "bg-ka-soft" : "bg-kb-soft") : ""} ${o.code === value ? "font-semibold" : ""}`}
              >
                <span>
                  {o.name}
                  {alias ? <span className="text-sm font-normal text-muted"> ({alias})</span> : null}
                </span>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
