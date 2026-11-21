import { L35, MINISTRY_SAVINGS } from "@/lib/constants";
import { dateDa, kr } from "@/lib/format";
import { SOURCES } from "@/lib/data";

/** Date of a reading from the verified L 35 steps in constants.ts ("2." → 2. behandling). */
const reading = (n: string) => L35.steps.find((s) => s.label.startsWith(`${n} behandling`))!.date;

/** 2027 information only. No 2027 price is computed anywhere on the site. */
export function Info2027() {
  return (
    <section aria-labelledby="h-2027" data-testid="block-2027" className="rounded-2xl border border-line bg-paper p-4 sm:p-6">
      <h3 id="h-2027" className="text-lg font-semibold sm:text-xl">
        Pasning 2027
      </h3>
      <p className="mb-3 text-sm text-muted">Lovforslaget om lavere forældrebetaling og ministeriets skøn.</p>
      <p className="text-sm">
        <a href={L35.caseUrl} className="underline" target="_blank" rel="noopener noreferrer">
          {L35.number} ({L35.session})
        </a>{" "}
        er et lovforslag, ikke en vedtaget lov. {L35.proposal}
      </p>
      <p className="mt-2 text-sm">
        Status {dateDa(L35.checkedOn)}: <strong className="font-semibold">{L35.status.toLowerCase()}</strong>. 2. behandling er sat på dagsordenen{" "}
        {dateDa(reading("2."))} og 3. behandling {dateDa(reading("3."))}.
      </p>
      {/* Outside the sum and not a price for either kommune: the ministry's table is one tap away, not a second answer. */}
      <details className="group mt-3 text-sm">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
          <span>Ministeriets skøn over gennemsnitlig besparelse pr. barn om året</span>
          <span className="shrink-0 font-normal underline">
            <span className="group-open:hidden">Vis</span>
            <span className="hidden group-open:inline">Skjul</span>
          </span>
        </summary>
      <table className="w-full text-left text-sm">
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
      </details>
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
