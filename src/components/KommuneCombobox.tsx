"use client";

// ARIA 1.2 combobox with a listbox popup: type-ahead filter, arrow keys, Enter to pick, Escape to close.
// The input always shows the chosen kommune when not editing. The list opens on the chosen kommune, so Enter right
// after a tap or ArrowDown keeps it instead of picking the first name in the list.
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";

type Option = { code: string; name: string };

/** Lower case without diacritics; also lets "o" find "ø" and "aa" find "å". */
export function fold(s: string) {
  return s
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function filterOptions(options: Option[], query: string): Option[] {
  const q = fold(query.trim());
  if (!q) return options;
  const starts = options.filter((o) => fold(o.name).startsWith(q));
  const contains = options.filter((o) => !fold(o.name).startsWith(q) && fold(o.name).includes(q));
  return [...starts, ...contains];
}

/** The option to highlight when the list opens: the chosen kommune if it is in the list, else the first. */
export function openIndex(results: Option[], value: string | null): number {
  return Math.max(0, results.findIndex((o) => o.code === value));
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

  function openList() {
    if (open) return;
    setActive(openIndex(results, value));
    setOpen(true);
  }

  // When the list opens, centre the highlighted (chosen) kommune in the list. Only the list scrolls,
  // never the page, so opening it does not move the layout.
  useLayoutEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!open || !list || !el) return;
    list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight) / 2; // centred, with its neighbours around it
    // Only on open: arrow keys scroll in move().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function move(delta: number) {
    if (!open) return openList();
    const next = Math.max(0, Math.min(results.length - 1, active + delta));
    setActive(next);
    listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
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
        onClick={openList}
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
            Ingen kommune hedder sådan
          </li>
        ) : (
          results.map((o, i) => (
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
              {o.name}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
