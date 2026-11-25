import type { Metadata } from "next";
import Link from "next/link";
import manifest from "../../../data/manifest.json";
import res88 from "../../../data/statbank/RES88.json";
import boern8 from "../../../data/statbank/BOERN8.json";
import { AM_BIDRAG, BESKAEFTIGELSESFRADRAG_MAX, BESKAEFTIGELSESFRADRAG_PCT, CONSTANTS, GRUNDSKYLD_CAP_SOURCE, GRUNDVAERDI_LOOKUP, JOBFRADRAG_BUND, JOBFRADRAG_MAX, JOBFRADRAG_PCT, PERSONFRADRAG, L35, MINISTRY_SAVINGS, type Constant } from "@/lib/constants";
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
  ["placering", "Placering blandt de 98"],
  ["2027", "2027"],
  ["satser", "Faste satser, vi bruger"],
  ["kilder", "Datakilder"],
  ["begraensninger", "Kendte begrænsninger"],
  ["privatliv", "Privatliv"],
];

const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-10 mb-3 scroll-mt-4 text-lg font-semibold">
    {children}
  </h2>
);

export default function Metode() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="max-w-3xl">
      <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Metode og kilder</h1>
      <p className="mt-3 max-w-[60ch] text-base text-muted">
        Kommunespænd sammenligner de udgifter, der afhænger af, hvilken kommune man bor i. Alle tal kommer fra Danmarks Statistik, og de
        få faste satser, vi selv bruger, står nedenfor med kilde. {DISCLAIMER}
      </p>

      <nav aria-labelledby="h-toc" className="mt-6 max-w-[60ch] rounded-2xl bg-surface p-4 shadow-panel sm:p-6">
        <h2 id="h-toc" className="text-sm font-semibold text-muted">
          På denne side
        </h2>
        <ul className="mt-1 grid grid-cols-2 gap-x-4">
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center text-sm text-ink underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-3 text-base leading-relaxed [&_blockquote]:max-w-[60ch] [&_li]:max-w-[60ch] [&_p]:max-w-[60ch]">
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
        <blockquote className="border-l-4 border-line pl-4 text-sm text-muted">
          Fodnote fra Danmarks Statistik ({res88.table}): {res88.footnote?.text}
        </blockquote>

        <H2 id="grundskyld">Grundskyld</H2>
        <p>
          Promillen er tabel PSKAT (grundskyldspromille). Den er kontrolleret mod tabel EJDSK2, som har den samme promille for alle kommuner.
          Hvis du skriver en grundværdi, regner vi grundskyld for en ny køber som promillen × 80 % af grundværdien. De 80 % er
          beskatningsgrundlaget efter ejendomsskattelovens § 17, stk. 2 (
          <a href={CONSTANTS.find((c) => c.id === "grundskyld-grundlag")!.source.url} className="underline" target="_blank" rel="noopener noreferrer">
            Den juridiske vejledning C.H.4.3.4.1
          </a>
          ).
        </p>
        <p>
          Grundværdien for en bolig, du ikke ejer endnu, er offentlig: søg adressen på{" "}
          <a href={GRUNDVAERDI_LOOKUP.url} className="underline" target="_blank" rel="noopener noreferrer">
            Vurderingsstyrelsens Vurderingsportalen
          </a>{" "}
          og skift kortet til grundværdi. Vurderingsstyrelsen skriver, at værdierne på kortet ikke er juridisk bindende.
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
        <blockquote className="border-l-4 border-line pl-4 text-sm text-muted">
          Fodnote fra Danmarks Statistik ({boern8.table}): {boern8.footnote?.text}
        </blockquote>

        <H2 id="placering">Placering blandt de 98</H2>
        <p>
          Hver kommuneside viser kommunens plads blandt kommunerne for skat og pasning, fx &quot;3. laveste af 98&quot;. Sådan finder vi den:
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>
            Vi tæller kun kommuner med et offentliggjort tal. For pasning tæller kun kommuner, der har pasningstypen, så der kan stå færre end
            98.
          </li>
          <li>
            Pladsen er 1 plus antallet af kommuner med et lavere tal. Har flere kommuner præcis det samme tal, deler de pladsen, og der står
            &quot;(delt plads)&quot;.
          </li>
          <li>
            Ligger kommunen i den laveste halvdel, tæller vi fra den laveste (&quot;3. laveste&quot;). Ellers tæller vi fra den højeste
            (&quot;12. højeste&quot;).
          </li>
          <li>
            Vuggestue og børnehave placeres efter det, husstanden betaler: takst + frokost, blandt kommuner, der har offentliggjort begge. Er
            frokosten med i taksten, tæller taksten. Mangler kommunens frokosttakst, placeres den efter taksten alene blandt alle kommuner med
            en takst, og der står &quot;efter takst alene&quot;.
          </li>
          <li>
            Strimlen under tallet har samme skala for alle kommuner: laveste til venstre, højeste til højre. Stregen er hele landet. Danmarks
            Statistik har intet landstal for takst + frokost, så der er ingen streg, når vuggestue og børnehave placeres efter takst +
            frokost.
          </li>
          <li>Hele landet er Danmarks Statistiks eget tal for hele landet i samme tabel. Vi regner det ikke selv ud.</li>
          <li>Normering får ingen placering. Tallet står kun ved siden af tallet for hele landet.</li>
        </ul>

        <H2 id="2027">2027</H2>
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
          <table className="stack-sm w-full text-left text-sm">
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 pr-2 font-normal">Sats</th>
                <th scope="col" className="py-2 pr-2 text-right font-normal">Værdi</th>
                <th scope="col" className="py-2 pr-2 font-normal">Kilde</th>
                <th scope="col" className="py-2 font-normal">Kontrolleret</th>
              </tr>
            </thead>
            <tbody>
              {CONSTANTS.map((c) => (
                <tr key={c.id} className="border-t border-line align-top">
                  <td className="py-2 pr-2 font-semibold sm:font-normal">{c.label} ({c.year})</td>
                  <td data-label="Værdi" className="num py-2 pr-2 whitespace-nowrap sm:text-right">{valueText(c)}</td>
                  <td data-label="Kilde" className="py-2 pr-2">
                    <a href={c.source.url} className="underline" target="_blank" rel="noopener noreferrer">
                      {c.source.name}
                    </a>
                  </td>
                  <td data-label="Kontrolleret" className="py-2 whitespace-nowrap">
                    {dateDa(c.verifiedOn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <H2 id="kilder">Datakilder</H2>
        <p>
          Udgiver: {manifest.publisher}, Statistikbanken ({manifest.api}). Licens:{" "}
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
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-2 pr-2 font-normal">Tabel</th>
                <th scope="col" className="py-2 pr-2 font-normal">Periode</th>
                <th scope="col" className="py-2 pr-2 font-normal">Opdateret af DST</th>
                <th scope="col" className="py-2 pr-2 font-normal">Hentet</th>
                <th scope="col" className="py-2 text-right font-normal whitespace-nowrap">Celler (heraf ..)</th>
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
                  <td data-label="Hentet" className="py-2 pr-2 whitespace-nowrap">{dateDa(s.fetchedAt)}</td>
                  <td data-label="Celler (heraf ..)" className="num py-2 whitespace-nowrap sm:text-right">
                    {s.cells} ({s.missing})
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
