import Link from "next/link";
import { SourceLine } from "@/components/SourceLine";
import { KOMMUNER, NATIONAL, SOURCES, type Area } from "@/lib/data";
import { pct } from "@/lib/format";
import { taxDistribution } from "@/lib/tax-distribution";

function KommuneLinks({ areas }: { areas: Area[] }) {
  return areas.map((area, i) => (
    <span key={area.code}>
      {i > 0 ? ", " : ""}
      <Link href={`/kommune/${area.slug}`} className="inline-flex min-h-11 min-w-11 items-center underline">{area.name}</Link>
    </span>
  ));
}

export function HomeStory() {
  const { published, missing, range } = taxDistribution(KOMMUNER);
  const national = NATIONAL.tax.KOM;
  // Inset endpoints keep every stroke inside the SVG. Equal rates share a position, not an invented spread.
  const x = (rate: number) => !range || range.min === range.max ? 500 : 8 + (rate - range.min) / (range.max - range.min) * 984;
  const countryOnAxis = range && national !== null && national >= range.min && national <= range.max;

  return (
    <div className="mt-16 space-y-12">
      <section id="kommuneskat-i-danmark" aria-labelledby="national-heading" className="scroll-mt-4">
        <h2 id="national-heading" className="max-w-3xl text-xl font-semibold sm:text-2xl">
          {range ? range.min === range.max
            ? `Kommuneskatten er ${pct(range.min)} i alle kommuner med data`
            : `Kommuneskat: ${pct(range.min)} til ${pct(range.max)}`
            : "Kommuneskat i Danmark: no data"}
        </h2>
        <p className="mt-4 max-w-2xl text-muted">
          Kommuneskat {SOURCES.PSKAT.period}, uden kirkeskat. {published.length} af {KOMMUNER.length} kommuner har en offentliggjort sats.
        </p>
        {range && (
          <>
            <figure className="mt-6" aria-labelledby="tax-distribution-caption">
              <svg viewBox="0 0 1000 80" className="block h-20 w-full" preserveAspectRatio="none" role="img"
                aria-label={`Kommuneskat ${SOURCES.PSKAT.period}: ${published.length} kommuner fra ${pct(range.min)} til ${pct(range.max)}. Hele landet: ${national === null ? "no data" : pct(national)} (DST).`}>
                <line x1="8" x2="992" y1="40" y2="40" stroke="var(--line)" strokeWidth="8" strokeLinecap="round" />
                {published.map(({ area, rate }) => (
                  <line key={area.code} data-national-rate={area.code} x1={x(rate)} x2={x(rate)} y1="28" y2="52" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
                ))}
                {countryOnAxis && <line x1={x(national!)} x2={x(national!)} y1="12" y2="68" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />}
              </svg>
              <div className="num flex justify-between gap-6 text-sm">
                <span>Lavest {pct(range.min)}</span><span className="text-right">Højest {pct(range.max)}</span>
              </div>
              <figcaption id="tax-distribution-caption" className="mt-4 max-w-2xl text-sm text-muted">
                En kort streg pr. kommune. Ens satser overlapper.
                {countryOnAxis ? " Den lange streg viser Hele landet." : ""}
                {" "}Hele landet: {national === null ? "no data" : pct(national)} (DST), ikke et simpelt gennemsnit af kommunernes satser.
              </figcaption>
            </figure>
            <dl className="mt-4 grid gap-4 text-base sm:grid-cols-2 sm:gap-8">
              <div><dt className="font-semibold">Laveste sats: {pct(range.min)}</dt><dd><KommuneLinks areas={range.lowest} /></dd></div>
              <div><dt className="font-semibold">Højeste sats: {pct(range.max)}</dt><dd><KommuneLinks areas={range.highest} /></dd></div>
            </dl>
          </>
        )}
        {missing.length > 0 && <p className="mt-4 text-sm text-warn">Kommuneskat: no data for {missing.map((area) => area.name).join(", ")}. De er ikke med i figuren.</p>}
        <p className="mt-4 max-w-2xl">
          Den laveste kommuneskat giver ikke nødvendigvis den laveste regning. Kirkeskat, pasning og grundskyld kan trække i hver sin retning.
          Brug jeres husstand i sammenligningen ovenfor for at se forskellen i kroner.
        </p>
        <SourceLine source={SOURCES.PSKAT} />
      </section>
      <section aria-labelledby="home-method" className="max-w-2xl">
        <h2 id="home-method" className="text-xl font-semibold">Sådan har vi gjort</h2>
        <p className="mt-3">
          Vi sammenligner Danmarks Statistiks satser og takster for de to kommuner med de tal, du skriver.
          Manglende data udelades af summen. Normering viser børn pr. voksen og indgår ikke som en udgift.
          Beregningen er vejledende, ikke en skatteopgørelse. Friplads, søskendetilskud, skatteloft og skatterabatter er ikke med.
        </p>
        <Link href="/metode" className="mt-2 inline-flex min-h-11 items-center underline">Se metode, tabeller og begrænsninger</Link>
      </section>
      <section aria-labelledby="home-privacy" className="max-w-2xl">
        <h2 id="home-privacy" className="text-xl font-semibold">Dine tal bliver i din browser</h2>
        <p className="mt-3">
          Løn, børn og grundværdi sendes ikke til os. Et delt link indeholder kun de to kommunekoder.
          Ingen konto, cookies eller statistik-scripts.
        </p>
      </section>
      <section aria-labelledby="home-about" className="max-w-2xl">
        <h2 id="home-about" className="text-xl font-semibold">Om Kommunespænd</h2>
        <p className="mt-3">
          Kommunespænd er et uafhængigt værktøj til husstande, der overvejer at flytte mellem to kommuner.
          Vi er ikke en myndighed. Danmarks Statistik er kilden til de offentliggjorte tal;
          din forskudsopgørelse og kommunens aktuelle takster er grundlaget for det, du skal betale.
        </p>
      </section>
    </div>
  );
}
