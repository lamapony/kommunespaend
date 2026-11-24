// Kommune page rank wording and search snippet. One source, so the meta description says what the page shows.
import type { Area, Cell } from "./data";
import { pct, promille } from "./format";
import { rankOf } from "./model";

/** "3. laveste af 97" in the lower half, "22. højeste af 98" in the upper half. Ties say so. */
export function rankText(value: Cell, all: Cell[]) {
  const r = rankOf(value, all);
  if (r === null || value === null) return null;
  const nums = all.filter((v): v is number => v !== null);
  const fromTop = nums.filter((v) => v > value).length + 1;
  const low = r.rank <= Math.ceil(r.of / 2);
  return {
    text: `${low ? r.rank : fromTop}. ${low ? "laveste" : "højeste"} af ${r.of}${r.tied ? " (delt plads)" : ""}`,
    rank: `${r.rank}/${r.of}`,
    pos: r.of > 1 ? (r.rank - 1) / (r.of - 1) : 0,
  };
}

/**
 * Meta description for a kommune page: the kommune's own published rates first, so a search result or a shared
 * link answers "what is the kommuneskat in X" before the click. Figures are the PSKAT cells as the page renders
 * them; a missing cell is left out of the sentence, never written as 0.
 */
export function kommuneDescription(
  k: Area,
  all: Area[],
  national: Area,
  periods: { tax: string; care: string; ratio: string },
): string {
  const parts: string[] = [];
  const kom = k.tax.KOM;
  if (kom !== null) {
    const rank = rankText(kom, all.map((a) => a.tax.KOM));
    const vs = national.tax.KOM !== null ? ` mod ${pct(national.tax.KOM)} i hele landet` : "";
    parts.push(`kommuneskat ${periods.tax} er ${pct(kom)}${vs}${rank ? `, ${rank.text}` : ""}.`);
  }
  const rest = [
    k.tax.KIRKE !== null ? `kirkeskat ${pct(k.tax.KIRKE)}` : null,
    k.tax.GRUND !== null ? `grundskyldspromille ${promille(k.tax.GRUND)}` : null,
  ].filter(Boolean);
  if (rest.length) {
    const s = rest.join(", ");
    parts.push(`${kom === null ? `${s} ${periods.tax}` : s[0].toUpperCase() + s.slice(1)}.`);
  }
  const care = `Pris på dagpleje, vuggestue, børnehave og SFO ${periods.care} og normering ${periods.ratio}, sammenlignet med hele landet. Tal fra Danmarks Statistik.`;
  if (!parts.length) {
    return `${k.name} Kommune: kommuneskat, kirkeskat og grundskyldspromille ${periods.tax}, ${care[0].toLowerCase()}${care.slice(1)}`;
  }
  return `${k.name} Kommune: ${parts.join(" ")} ${care}`;
}
