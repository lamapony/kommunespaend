// Sentences about the L 35 bill. The site is static and may be read weeks after the last check, so nothing here
// says a reading "is scheduled" in the present tense: every status sentence is dated to the day it was checked.
import { L35 } from "./constants";
import { dateDa } from "./format";

type Step = { date: string; label: string };

const SCHEDULED = " (på dagsordenen)";

/** Keep "2. behandling" and "24. november" together at a line break. */
const nb = (s: string) => s.replace(/(\d\.) /g, "$1\u00a0");

/** Readings that were on Folketingets agenda on the day of the check, in date order. */
export function scheduledReadings(steps: readonly Step[] = L35.steps) {
  return steps
    .filter((s) => s.label.endsWith(SCHEDULED))
    .map((s) => ({ date: s.date, label: s.label.slice(0, -SCHEDULED.length) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** "Status 23. november 2026: betænkning afgivet, altså endnu ikke vedtaget." */
export function statusSentence(l: Pick<typeof L35, "status" | "adopted" | "checkedOn"> = L35) {
  return nb(`Status ${dateDa(l.checkedOn)}: ${l.status.toLowerCase()}${l.adopted ? "" : ", altså endnu ikke vedtaget"}.`);
}

/**
 * "2. behandling var da sat på dagsordenen 24. november 2026 og 3. behandling 3. december 2026." Past tense on
 * purpose: true on the day of the check and every day after. Null when nothing was scheduled.
 */
export function agendaSentence(steps: readonly Step[] = L35.steps) {
  const r = scheduledReadings(steps);
  if (!r.length) return null;
  const [first, ...rest] = r;
  const tail = rest.map((s) => `${s.label} ${dateDa(s.date)}`);
  const more = tail.length ? ` og ${tail.join(" og ")}` : "";
  return nb(`${first.label} var da sat på dagsordenen ${dateDa(first.date)}${more}.`);
}
