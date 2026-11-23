import { L35, MINISTRY_SAVINGS } from "@/lib/constants";
import { dateDa, kr } from "@/lib/format";
import { SOURCES } from "@/lib/data";
import { ExternalLink } from "./ExternalLink";

/** 2027 information only. No 2027 price is computed anywhere on the site. */
export function Info2027() {
  return (
    <section aria-labelledby="h-2027" data-testid="block-2027" className="rounded-2xl border border-line bg-paper p-4 sm:p-6">
      <h2 id="h-2027" className="mb-2 text-lg font-semibold">
        Billigere pasning fra 2027?
      </h2>
      <p className="text-sm">
        <ExternalLink href={L35.caseUrl}>
          {L35.number} ({L35.session})
        </ExternalLink>{" "}
        er et lovforslag, ikke en vedtaget lov. {L35.proposal}
      </p>
      <p className="mt-2 text-sm">
        Status {dateDa(L35.checkedOn)}: <strong>{L35.status.toLowerCase()}</strong>. 2. behandling er sat på dagsordenen{" "}
        {dateDa("2026-11-24")} og 3. behandling {dateDa("2026-12-03")}.
      </p>
      <table className="mt-3 w-full max-w-sm text-left text-sm">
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
        <ExternalLink href={L35.dataUrl}>
          Folketingets åbne data, {L35.number}
        </ExternalLink>
        , hentet {dateDa(L35.checkedOn)}.{" "}
        <ExternalLink href={MINISTRY_SAVINGS.url}>
          {MINISTRY_SAVINGS.publisher}
        </ExternalLink>
        , {dateDa(MINISTRY_SAVINGS.published)}, hentet {dateDa(MINISTRY_SAVINGS.checkedOn)}.
      </p>
    </section>
  );
}
