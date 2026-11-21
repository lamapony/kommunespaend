"use client";

// ARIA 1.2 combobox with a listbox popup: type-ahead filter, arrow keys, Enter to pick, Escape to close.
// The input always shows the chosen kommune when not editing.
import { useId, useMemo, useRef, useState } from "react";

type Option = { code: string; name: string };

/** Lower case without diacritics; also lets "o" find "ø" and "aa" find "å". */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    // "Høje Taastrup" finds "Høje-Taastrup", "Lyngby Taarbæk" finds "Lyngby-Taarbæk".
    .replace(/[-\s]+/g, " ");
}

export function filterOptions(options: Option[], query: string): Option[] {
  const q = fold(query.trim());
  if (!q) return options;
  const starts = options.filter((o) => fold(o.name).startsWith(q));
  const contains = options.filter((o) => !fold(o.name).startsWith(q) && fold(o.name).includes(q));
  return [...starts, ...contains];
}

export function KommuneCombobox({
  label,
  options,
  value,
  onChange,
  tone,
  compact = false,
}: {
  label: string;
  options: Option[];
  value: string | null;
  onChange: (code: string) => void;
  /** a = teal (kommune A), b = plum (kommune B), n = neutral (a lookup that is not one of the pair). */
  tone: "a" | "b" | "n";
  /** Side by side in half a phone column: 15 px with narrower padding below 640 px, long names end in an ellipsis. */
  compact?: boolean;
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

  const ring = tone === "a" ? "border-ka" : tone === "b" ? "border-kb" : "border-field";
  const swatch = tone === "a" ? "bg-ka" : tone === "b" ? "bg-kb" : null;

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink">
        {swatch && <span aria-hidden="true" data-mark className={`inline-block h-3 w-3 rounded-[3px] ${swatch}`} />}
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
        className={`block min-h-12 w-full rounded-[10px] border-2 bg-surface font-semibold text-ellipsis ${compact ? "px-2 text-sm sm:px-3 sm:text-base" : "px-3 text-base"} text-ink placeholder:font-normal placeholder:text-muted ${ring}`}
      />
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        hidden={!open}
        className={`absolute z-20 mt-1 max-h-72 overflow-auto ${compact ? `w-max min-w-full max-w-[min(20rem,calc(100vw-2rem))] ${tone === "b" ? "right-0" : "left-0"}` : "w-full"} rounded-[10px] border border-line bg-surface py-1 shadow-panel`}
      >
        {results.length === 0 ? (
          <li role="option" aria-selected={false} aria-disabled="true" className="px-3 py-3 text-sm text-muted">
            Ingen kommune hedder sådan
          </li>
        ) : (
          results.map((o, i) => (
            <li
              key={o.code}
              id={`${id}-opt-${o.code}`}
              data-index={i}
              data-active={i === active || undefined}
              role="option"
              aria-selected={o.code === value}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(o)}
              onMouseMove={() => setActive(i)}
              className={`flex min-h-11 cursor-pointer items-center px-3 text-base ${i === active ? (tone === "a" ? "bg-ka-soft" : tone === "b" ? "bg-kb-soft" : "bg-paper") : ""} ${o.code === value ? "font-semibold" : ""}`}
            >
              {o.name}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
