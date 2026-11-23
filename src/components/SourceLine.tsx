import type { Source } from "@/lib/data";
import { ExternalLink } from "./ExternalLink";

/** Visible source line under every figure block: publisher, table (linked to the official page) and period. */
export function SourceLine({ source, extra }: { source: Pick<Source, "table" | "period" | "url" | "title">; extra?: string }) {
  return (
    <p className="mt-4 border-t border-line pt-3 text-xs text-muted" data-testid="source">
      Kilde: Danmarks Statistik,{" "}
      <ExternalLink href={source.url} title={source.title}>
        {source.table}
      </ExternalLink>
      , {source.period}.{extra ? ` ${extra}` : ""}
    </p>
  );
}
