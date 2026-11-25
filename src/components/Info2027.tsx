import { L35, MINISTRY_SAVINGS } from "@/lib/constants";
import { dateDa, kr } from "@/lib/format";
import { SOURCES } from "@/lib/data";

const SCHEDULED = " (på dagsordenen)";

/**
 * Readings that were on Folketingets agenda on the day of the check, from the verified L 35 steps in constants.ts:
 * "3. behandling 3. december 2026". A reading that has taken place is never in this list, so the box cannot announce
 * a past date as coming up.
 */
const scheduled = L35.steps
  .filter((s) => s.label.endsWith(SCHEDULED))
  // No-break space after "3." so "3. behandling" and "3. december" never split at a line end.
  .map((s) => `${s.label.slice(0, -SCHEDULED.length)} ${dateDa(s.date)}`.replace(/(\d\.) /g, "$1\u00a0"));

/** 2027 information only. No 2027 price is computed anywhere on the site. */
export function Info2027() {
  return (
    <section aria-labelledby="h-2027" data-testid="block-2027" className="rounded-2xl border border-line bg-paper p-4 sm:p-6">
      <h2 id="h-2027" className="mb-2 text-lg font-semibold">
        Billigere pasning fra 2027?
      </h2>
      <p className="text-sm">
        <a href={L35.caseUrl} className="underline" target="_blank" rel="noopener noreferrer">
          {L35.number} ({L35.session})
        </a>{" "}
        er et lovforslag, ikke en vedtaget lov. {L35.proposal}
      </p>
      <p className="mt-2 text-sm" data-testid="l35-status">
        Status {dateDa(L35.checkedOn)}: <strong>{L35.status.toLowerCase()}</strong>.
        {scheduled.length > 0 && ` På dagsordenen den dag: ${scheduled.join(" og ")}.`}
      </p>
      <table className="mt-3 w-full text-left text-sm">
        <caption className="mb-1 text-left text-sm font-semibold">Ministeriets skøn over gennemsnitlig besparelse pr. barn om året</caption>
        <tbody>
          {MINISTRY_SAVINGS.rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th scope="row" className="py-1.5 font-normal">
                {r.label}
              </th>
              <td className="num py-1.5 text-right font-semibold">ca. {kr(r.kr)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-muted">{MINISTRY_SAVINGS.basis} Besparelsen varierer mellem kommuner og familier.</p>
      <p className="mt-2 text-sm text-muted">
        Vi regner ikke 2027-priser ud for de enkelte kommuner. Statistikbankens takster ({SOURCES.RES88.table}) går til{" "}
        {SOURCES.RES88.period}.
      </p>
      <p className="mt-4 border-t border-line pt-3 text-xs text-muted" data-testid="source">
        Kilder:{" "}
        <a href={L35.dataUrl} className="underline" target="_blank" rel="noopener noreferrer">
          Folketingets åbne data, {L35.number}
        </a>
        , hentet {dateDa(L35.checkedOn)}.{" "}
        <a href={MINISTRY_SAVINGS.url} className="underline" target="_blank" rel="noopener noreferrer">
          {MINISTRY_SAVINGS.publisher}
        </a>
        , {dateDa(MINISTRY_SAVINGS.published)}, hentet {dateDa(MINISTRY_SAVINGS.checkedOn)}.
      </p>
    </section>
  );
}
