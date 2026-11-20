import type { Source } from "@/lib/data";
import { dateDa } from "@/lib/format";

/**
 * Visible source line under every figure block: publisher, table (linked to the official page), period and the date
 * Danmarks Statistik last updated the table, so a reader can see how fresh the figures are.
 */
export function SourceLine({ source, extra }: { source: Pick<Source, "table" | "period" | "url" | "title" | "updated">; extra?: string }) {
  return (
    <p className="mt-4 border-t border-line pt-3 text-xs text-muted" data-testid="source">
      Kilde: Danmarks Statistik,{" "}
      <a href={source.url} className="underline" target="_blank" rel="noopener noreferrer" title={source.title}>
        {source.table}
      </a>
      , {source.period}, opdateret {dateDa(source.updated)}.{extra ? ` ${extra}` : ""}
    </p>
  );
}
