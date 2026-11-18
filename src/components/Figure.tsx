import type { Cell, TableId } from "@/lib/data";
import { kr, LUNCH_INCLUDED, MISSING_CARE, pct, promille, ratio } from "@/lib/format";

export type FigFormat = "pct" | "promille" | "kr" | "ratio" | "lunch";

const fmt: Record<FigFormat, (n: number) => string> = {
  pct,
  promille,
  kr,
  ratio,
  lunch: (n) => (n === 0 ? LUNCH_INCLUDED : kr(n)),
};

/**
 * A published StatBank cell, rendered exactly. `data-figure` = "TABLE:area:series" lets the audit spec compare the
 * text with data/statbank. A missing cell (`..`) renders the missing text, never 0.
 */
export function Fig({
  table,
  area,
  series,
  value,
  format,
  missing = MISSING_CARE,
  className = "",
}: {
  table: TableId;
  area: string;
  series: string;
  value: Cell;
  format: FigFormat;
  missing?: string;
  className?: string;
}) {
  if (value === null) {
    return (
      <span data-figure={`${table}:${area}:${series}`} data-missing="" className={`whitespace-nowrap text-sm font-normal text-warn ${className}`}>
        {missing}
      </span>
    );
  }
  const quiet = format === "lunch" && value === 0 ? "font-normal" : "";
  return (
    <span data-figure={`${table}:${area}:${series}`} className={`num whitespace-nowrap ${quiet} ${className}`}>
      {fmt[format](value)}
    </span>
  );
}
