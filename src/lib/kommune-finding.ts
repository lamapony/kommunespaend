import type { Cell } from "./data";
import { pct } from "./format";

/** Compare published rates only, never infer the household's overall cost. */
export function kommuneFinding(name: string, rate: Cell, national: Cell, period: string) {
  if (rate === null) return {
    heading: `${name}: no data for kommuneskat`,
    detail: `Kommuneskat ${period} er ikke offentliggjort for ${name}.`,
  };
  if (national === null) return {
    heading: `${name}: kommuneskat ${pct(rate)}`,
    detail: `Kommuneskat ${period} er ${pct(rate)}. Hele landet: no data.`,
  };
  const difference = Math.round((rate - national) * 100) / 100;
  const relation = difference === 0 ? "lig med" : difference < 0 ? "under" : "over";
  return {
    heading: `${name}: kommuneskat ${relation} hele landet`,
    detail: `Kommuneskat ${period} er ${pct(rate)} mod ${pct(national)} for hele landet${difference === 0 ? "." : `, en forskel på ${pct(Math.abs(difference)).replace(" %", "")} procentpoint.`}`,
  };
}
