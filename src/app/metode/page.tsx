import type { Metadata } from "next";
import Link from "next/link";
import manifest from "../../../data/manifest.json";
import res88 from "../../../data/statbank/RES88.json";
import boern8 from "../../../data/statbank/BOERN8.json";
import { AM_BIDRAG, BESKAEFTIGELSESFRADRAG_MAX, BESKAEFTIGELSESFRADRAG_PCT, CONSTANTS, GRUNDSKYLD_CAP_SOURCE, JOBFRADRAG_BUND, JOBFRADRAG_MAX, JOBFRADRAG_PCT, PERSONFRADRAG, L35, MINISTRY_SAVINGS, type Constant } from "@/lib/constants";
import { dateDa } from "@/lib/format";
import { DISCLAIMER, openGraph } from "@/lib/site";

export const metadata: Metadata = {
  title: "Metode og kilder: sådan regner vi kommuneskat, pasning og grundskyld",
  description:
    "Sådan beregner Kommunespænd forskellen mellem to kommuner: kilder i Danmarks Statistik (PSKAT, RES88, BOERN8, EJDSK2), satser, forenklinger og kendte begrænsninger.",
  alternates: { canonical: "/metode" },
  openGraph: openGraph("Metode og kilder", "Sådan beregner Kommunespænd forskellen mellem to kommuner, med kilder og begrænsninger.", "/metode"),
};

const valueText = (c: Constant) =>
  c.unit === "pct"
    ? `${c.value.toLocaleString("da-DK")} %`
    : c.unit === "kr"
      ? `${c.value.toLocaleString("da-DK")} kr.`
      : `${(c.value * 100).toLocaleString("da-DK")} %`;

const TOC: [string, string][] = [
  ["skat", "Kommuneskat og kirkeskat"],
  ["pasning", "Pasning"],
  ["grundskyld", "Grundskyld"],
  ["normering", "Normering"],
  ["placering", "Placering blandt 98"],
  ["2027", "2027-priser"],
  ["satser", "Faste satser, vi bruger"],
  ["kilder", "Datakilder"],
  ["begraensninger", "Kendte begrænsninger"],
  ["privatliv", "Privatliv"],
];

/** One date for a whole column when every row has the same one, so it is stated once instead of in every row. */
const single = (dates: string[]) => (new Set(dates.map(dateDa)).size === 1 ? dateDa(dates[0]) : null);
const CHECKED_ONCE = single(CONSTANTS.map((c) => c.verifiedOn));
const FETCHED_ONCE = single(manifest.sources.map((s) => s.fetchedAt));

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-10 mb-3 scroll-mt-4 text-lg font-semibold">
    {children}
  </h2>
);

export default function Metode() {
  return (
    <main id="main" tabIndex={-1} className="focus:outline-none mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-[40rem]">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Metode og kilder</h1>
        <p className="mt-3 text-base text-muted">
          Kommunespænd sammenligner de udgifter, der afhænger af, hvilken kommune man bor i. Alle tal kommer fra Danmarks Statistik, og de
          få faste satser, vi selv bruger, står nedenfor med kilde. {DISCLAIMER}
        </p>
      </div>

      {/* The method in three steps and how fresh the tables are, before the detail: the executive path of this page. */}
      <section aria-labelledby="h-kort" className="mt-6 max-w-[40rem] border-l-2 border-ink pl-4" data-testid="metode-kort">
        <h2 id="h-kort" className="text-lg font-semibold">
          Kort fortalt
        </h2>
        <ol className="mt-2 ml-5 list-decimal space-y-1 text-base">
          <li>Satser og takster kommer fra Danmarks Statistik: PSKAT (skat og grundskyld), RES88 (pasning) og BOERN8 (normering).</li>
          <li>Vi regner jeres husstand om til kroner om året, linje for linje, rundet til hele kroner.</li>
          <li>Forskellen er summen af de linjer, hvor begge kommuner har et tal. En linje, der mangler, står uden for summen.</li>
        </ol>
        <p className="mt-2 text-sm text-muted">
          Senest opdateret af Danmarks Statistik:{" "}
          {manifest.sources
            .filter((x) => x.table !== "EJDSK2")
            .map((x) => `${x.table} ${dateDa(x.updated)}`)
            .join(", ")}
          .{" "}
          <a href="#kilder" className="underline">
            Alle datakilder
          </a>
        </p>
      </section>

      {/* One measure (40rem, under 80 characters a line) for prose, tables and footnotes; from lg the contents sit in a sticky rail to the right. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)] lg:gap-12">
      <nav aria-labelledby="h-toc" className="mt-6 max-w-2xl rounded-2xl bg-surface p-4 shadow-panel sm:p-6 lg:sticky lg:top-6 lg:order-2 lg:max-w-xs lg:self-start">
        <h2 id="h-toc" className="text-sm font-semibold text-muted">
          På denne side
        </h2>
        <ol className="mt-1 sm:columns-2 lg:columns-1">
          {TOC.map(([id, label]) => (
            <li key={id} className="break-inside-avoid">
              <a href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center text-sm text-ink underline">
                {label}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="max-w-[40rem] space-y-3 text-base leading-relaxed lg:order-1">
        <H2 id="skat">Kommuneskat og kirkeskat</H2>
        <p>
          Satserne er Danmarks Statistiks tabel PSKAT (kommunal udskrivningsprocent og kirkeskatteprocent). For hver voksen regner vi et
          kommunalt skattegrundlag ud fra løn før skat, med reglerne for 2026:
        </p>
        <ol className="ml-5 list-decimal space-y-1">
          <li>Am-bidrag: {valueText(AM_BIDRAG)} af lønnen trækkes fra.</li>
          <li>Beskæftigelsesfradrag: {valueText(BESKAEFTIGELSESFRADRAG_PCT)} af lønnen, højst {valueText(BESKAEFTIGELSESFRADRAG_MAX)}</li>
          <li>Jobfradrag: {valueText(JOBFRADRAG_PCT)} af lønnen over {valueText(JOBFRADRAG_BUND)}, højst {valueText(JOBFRADRAG_MAX)}</li>
          <li>Det giver skattepligtig indkomst. Personfradraget på {valueText(PERSONFRADRAG)} trækkes fra (aldrig under 0).</li>
          <li>Kommuneskat = grundlaget × kommunens sats. Kirkeskat = grundlaget × kirkeskattesatsen, kun for medlemmer af folkekirken.</li>
        </ol>
        <p>
          Vi antager, at al indkomst er lønindkomst uden egen pensionsindbetaling og ATP, og vi medregner ikke andre fradrag (befordring,
          fagforening, renter). Med &quot;avanceret&quot; kan du skrive skattepligtig indkomst direkte, så springer vi trin 1 til 3 over.
          Skatteloftet, som kan sænke mellemskatten i kommuner med høj skat, er ikke med.
        </p>

        <H2 id="pasning">Pasning</H2>
        <p>
          Taksterne er tabel RES88: årstakster pr. 1. januar for kommunale og selvejende tilbud. Dagpleje er inklusive frokost. For vuggestue
          og børnehave lægger vi kommunens særskilte frokosttakst til, når den findes. Er frokosttaksten 0, er frokosten med i den almindelige
          takst. To prikker (..) i tabellen betyder, at pasningstypen ikke findes i kommunen: vi viser det som &quot;Findes ikke i
          kommunen&quot; og tager linjen ud af summen.
        </p>
        <p>
          Beløbet er den fulde takst før søskendetilskud og økonomisk fripladstilskud. Søskendetilskud er ikke med i denne version, fordi det
          beregnes efter fripladstilskud og ud fra kommunens tilskud, som tabellen ikke viser.
        </p>
        <blockquote className="max-w-[60ch] border-l border-line pl-4 text-sm text-muted">
          Fodnote fra Danmarks Statistik ({res88.table}): {res88.footnote?.text}
        </blockquote>

        <H2 id="grundskyld">Grundskyld</H2>
        <p>
          Promillen er tabel PSKAT (grundskyldspromille). Den er kontrolleret mod tabel EJDSK2, som har den samme promille for alle kommuner.
          Hvis du skriver en grundværdi, regner vi grundskyld for en ny køber som promillen × 80 % af grundværdien. De 80 % er
          beskatningsgrundlaget efter ejendomsskattelovens § 17, stk. 2{" "}
          <span className="whitespace-nowrap">
            (
            <a href={CONSTANTS.find((c) => c.id === "grundskyld-grundlag")!.source.url} className="underline" target="_blank" rel="noopener noreferrer">
              Den juridiske vejledning C.H.4.3.4.1
            </a>
            ).
          </span>
        </p>
        <p>
          Det er vejledende. Stigningsbegrænsningen (
          <a href={GRUNDSKYLD_CAP_SOURCE.url} className="underline" target="_blank" rel="noopener noreferrer">
            C.H.4.6.2
          </a>
          ) og skatterabatten for ejere fra før 2024 kræver oplysninger om den konkrete ejendom og er ikke med. Det rigtige beløb for en
          bestemt bolig står på forskudsopgørelsen.
        </p>

        <H2 id="normering">Normering</H2>
        <p>
          Tabel BOERN8: gennemsnitligt antal børn pr. voksen med pædagogiske opgaver i kommunale og selvejende daginstitutioner og dagpleje.
          Tallet vises ved siden af beløbene og regnes ikke om til kroner.
        </p>
        {/* A long footnote (about 1.000 characters): folded, one tap to read. It is a footnote, not the source line. */}
        <details className="max-w-[60ch] border-l border-line pl-4 text-sm text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center text-ink underline">Fodnote fra Danmarks Statistik ({boern8.table})</summary>
          <p className="pb-2 whitespace-pre-line">{boern8.footnote?.text?.trim()}</p>
        </details>

        <H2 id="placering">Placering blandt 98</H2>
        <p>
          Kommunesiderne viser kommunens plads blandt de kommuner, der har et tal, på én strimmel fra lavest til højest. Den sorte streg er
          hele landet. Delt plads betyder, at flere kommuner har samme tal; prikken står midt i gruppen. Deler mere end tre kommuner
          pladsen, står hele spændet af pladser (&quot;N.&ndash;M. laveste&quot; eller &quot;N.&ndash;M. højeste&quot;); går spændet over
          midten, tælles det fra lavest.
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Pasning: placeringen tæller kun kommuner, der har pasningstypen.</li>
          <li>
            Vuggestue og børnehave placeres efter takst + frokost blandt kommuner, der har offentliggjort begge. Mangler kommunens
            frokosttakst, placeres den efter taksten alene, og det står ved tallet.
          </li>
          <li>
            Danmarks Statistik offentliggør ingen frokosttakst for hele landet. Der er derfor intet landstal for prisen med frokost:
            sammenligningen med hele landet gælder taksten alene, og strimlen har ingen streg for hele landet.
          </li>
          <li>Normering: 0,0 for en pasningstype, som ifølge RES88 ikke findes i kommunen, er ikke et forhold og tæller ikke med.</li>
        </ul>

        <H2 id="2027">2027-priser</H2>
        <p>
          Vi regner ikke 2027-priser ud. {L35.number} er et lovforslag. Status i Folketingets åbne data {dateDa(L35.checkedOn)}:{" "}
          {L35.status.toLowerCase()}.
        </p>
        <ul className="ml-5 list-disc space-y-1">
          {L35.steps.map((s) => (
            <li key={s.date + s.label}>
              {dateDa(s.date)}: {s.label}
            </li>
          ))}
        </ul>
        <p>
          Ministeriets skøn over den gennemsnitlige besparelse står i{" "}
          <a href={MINISTRY_SAVINGS.url} className="underline" target="_blank" rel="noopener noreferrer">
            nyheden fra {dateDa(MINISTRY_SAVINGS.published)}
          </a>
          . {MINISTRY_SAVINGS.basis}
        </p>

        <H2 id="satser">Faste satser, vi bruger</H2>
        <div>
          <table className="stack-sm lead-value w-full text-left text-sm">
            {CHECKED_ONCE && <caption className="pb-1 text-left text-sm text-muted">Alle satser kontrolleret {CHECKED_ONCE}.</caption>}
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 pr-2 font-normal">Sats og kilde</th>
                <th scope="col" className="py-2 pr-2 text-right font-normal">Værdi</th>
                {CHECKED_ONCE ? null : <th scope="col" className="py-2 font-normal">Kontrolleret</th>}
              </tr>
            </thead>
            <tbody>
              {CONSTANTS.map((c) => (
                <tr key={c.id} className="border-t border-line align-top">
                  {/* The source sits on its own line under the constant, so a long source name never wraps in a narrow column. */}
                  <td className="py-2 pr-2">
                    <span className="block font-semibold">
                      {c.label} ({c.year})
                    </span>
                    <a href={c.source.url} className="underline" target="_blank" rel="noopener noreferrer">
                      {c.source.name}
                    </a>
                  </td>
                  <td data-label="Værdi" className="num py-2 whitespace-nowrap sm:pr-2 sm:text-right">{valueText(c)}</td>
                  {CHECKED_ONCE ? null : (
                    <td data-label="Kontrolleret" className="py-2 whitespace-nowrap">
                      {dateDa(c.verifiedOn)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H2 id="kilder">Datakilder</H2>
        <p>
          Udgiver: {manifest.publisher}, via{" "}
          <a href={manifest.api} className="underline" target="_blank" rel="noopener noreferrer">
            Statistikbankens API
          </a>
          . Licens:{" "}
          <a href={manifest.licence.url} className="underline" target="_blank" rel="noopener noreferrer">
            {manifest.licence.name}
          </a>
          , gengivet med kildeangivelse efter{" "}
          <a href={manifest.licence.terms} className="underline" target="_blank" rel="noopener noreferrer">
            Danmarks Statistiks vilkår
          </a>
          .
        </p>
        <div data-testid="manifest">
          <table className="stack-sm w-full text-left text-sm">
            {FETCHED_ONCE && <caption className="pb-1 text-left text-sm text-muted">Alle tabeller hentet {FETCHED_ONCE}.</caption>}
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 pr-2 font-normal">Tabel</th>
                <th scope="col" className="py-2 pr-2 font-normal">Periode</th>
                <th scope="col" className="py-2 pr-2 font-normal">Opdateret af DST</th>
                {FETCHED_ONCE ? null : <th scope="col" className="py-2 pr-2 font-normal">Hentet</th>}
                <th scope="col" className="py-2 text-right font-normal whitespace-nowrap">Celler (heraf mangler)</th>
              </tr>
            </thead>
            <tbody>
              {manifest.sources.map((s) => (
                <tr key={s.table} className="border-t border-line align-top">
                  <td className="py-2 pr-2">
                    <a href={s.url} className="underline" target="_blank" rel="noopener noreferrer">
                      {s.table}
                    </a>
                    <span className="block text-muted">{s.title}</span>
                  </td>
                  <td data-label="Periode" className="py-2 pr-2">{s.period}</td>
                  <td data-label="Opdateret af DST" className="py-2 pr-2 whitespace-nowrap">{dateDa(s.updated)}</td>
                  {FETCHED_ONCE ? null : <td data-label="Hentet" className="py-2 pr-2 whitespace-nowrap">{dateDa(s.fetchedAt)}</td>}
                  <td data-label="Celler (heraf mangler)" className="num py-2 whitespace-nowrap sm:text-right">
                    {s.cells.toLocaleString("da-DK")} ({s.missing.toLocaleString("da-DK")})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H2 id="begraensninger">Kendte begrænsninger</H2>
        <ul className="ml-5 list-disc space-y-1">
          <li>Private institutioner og privat pasning er ikke med; de fastsætter selv deres priser.</li>
          <li>Økonomisk fripladstilskud og søskendetilskud er ikke med. Mange familier betaler mindre end den fulde takst.</li>
          <li>Taksterne gælder pr. 1. januar. Kommunerne kan ændre dem i løbet af året.</li>
          <li>Grundskyld er vejledende for en ny køber. Ejere fra før 2024 har en skatterabat, og stigningsbegrænsningen er ikke med.</li>
          <li>Skatteloftet (samspillet med mellemskat ved høj kommuneskat) er ikke med.</li>
          <li>Ejendomsværdiskat er en statsskat og er ikke med.</li>
          <li>Normeringen er opgjort i den kommune, hvor institutionen ligger, og er fra et andet år end taksterne.</li>
          <li>Ingen 2027-priser: tabellerne går til 2026 (normering til 2025).</li>
        </ul>

        <H2 id="privatliv">Privatliv</H2>
        <p>
          Siden er statisk. Det, du skriver (løn, børn, grundværdi), bliver i din browser og sendes ikke nogen steder hen. Kun de to
          kommunekoder står i adressen, så du kan dele en sammenligning. Ingen cookies, ingen statistik-scripts.
        </p>
        <p>
          <Link href="/" className="inline-flex min-h-11 items-center underline">
            Til sammenligningen
          </Link>
        </p>
      </div>
      </div>
    </main>
  );
}
