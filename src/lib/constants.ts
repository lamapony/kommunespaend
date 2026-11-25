// Every number the model uses that is NOT in the fetched StatBank data lives here, with its official source
// and the date it was checked live. /metode prints this list. Change a value only together with its source.

export type Constant = {
  id: string;
  label: string;
  value: number;
  unit: "pct" | "kr" | "andel";
  year: number;
  /** Statute or official page that states the value. */
  source: { name: string; url: string };
  /** Date the source was fetched and the value read off it (HTTP 200). */
  verifiedOn: string;
};

/**
 * The income year the constants below are verified for. PSKAT rates for any other year must not be combined with
 * these deductions: data:check, a unit test and the client data module all refuse that combination, so a new
 * PSKAT year needs every constant re-verified (and its `year` changed) before the data can ship.
 */
export const RULES_YEAR = 2026;

const SKAT_FRADRAG = {
  name: "Skattestyrelsen: Beskæftigelses- og jobfradrag (LL § 9 J og § 9 K)",
  url: "https://skat.dk/borger/fradrag/arbejdsrelaterede-fradrag/beskaeftigelses-og-jobfradrag",
};

export const AM_BIDRAG: Constant = {
  id: "am-bidrag",
  label: "Arbejdsmarkedsbidrag",
  value: 8,
  unit: "pct",
  year: 2026,
  source: { name: "Skattestyrelsen: Am-bidrag (arbejdsmarkedsbidragsloven § 1)", url: "https://skat.dk/borger/am-bidrag" },
  verifiedOn: "2026-11-18",
};

export const PERSONFRADRAG: Constant = {
  id: "personfradrag",
  label: "Personfradrag",
  value: 54100,
  unit: "kr",
  year: 2026,
  source: {
    name: "Skatteministeriet: Beløbsgrænser reguleret efter PSL § 20, 2025-2026 (PSL § 10)",
    url: "https://svmn.dk/tal-og-metode/satser/regulering-af-beloebsgraenser/beloebsgraenser-i-skattelovgivningen-der-reguleres-efter-personskattelovens-20-2025-2026",
  },
  verifiedOn: "2026-11-18",
};

export const BESKAEFTIGELSESFRADRAG_PCT: Constant = {
  id: "beskaeftigelsesfradrag-pct",
  label: "Beskæftigelsesfradrag, sats",
  value: 12.75,
  unit: "pct",
  year: 2026,
  source: SKAT_FRADRAG,
  verifiedOn: "2026-11-18",
};

export const BESKAEFTIGELSESFRADRAG_MAX: Constant = {
  id: "beskaeftigelsesfradrag-max",
  label: "Beskæftigelsesfradrag, højst",
  value: 63300,
  unit: "kr",
  year: 2026,
  source: SKAT_FRADRAG,
  verifiedOn: "2026-11-18",
};

export const JOBFRADRAG_PCT: Constant = {
  id: "jobfradrag-pct",
  label: "Jobfradrag, sats",
  value: 4.5,
  unit: "pct",
  year: 2026,
  source: SKAT_FRADRAG,
  verifiedOn: "2026-11-18",
};

export const JOBFRADRAG_BUND: Constant = {
  id: "jobfradrag-bund",
  label: "Jobfradrag, af indkomst over",
  value: 235200,
  unit: "kr",
  year: 2026,
  source: SKAT_FRADRAG,
  verifiedOn: "2026-11-18",
};

export const JOBFRADRAG_MAX: Constant = {
  id: "jobfradrag-max",
  label: "Jobfradrag, højst",
  value: 3100,
  unit: "kr",
  year: 2026,
  source: SKAT_FRADRAG,
  verifiedOn: "2026-11-18",
};

export const GRUNDSKYLD_BASE_ANDEL: Constant = {
  id: "grundskyld-grundlag",
  label: "Beskatningsgrundlag for grundskyld, andel af grundværdien",
  value: 0.8,
  unit: "andel",
  year: 2026,
  source: {
    name: "Den juridiske vejledning C.H.4.3.4.1 (ejendomsskatteloven § 17, stk. 2)",
    url: "https://info.skat.dk/data.aspx?oid=2395756",
  },
  verifiedOn: "2026-11-18",
};

export const CONSTANTS: Constant[] = [
  AM_BIDRAG,
  PERSONFRADRAG,
  BESKAEFTIGELSESFRADRAG_PCT,
  BESKAEFTIGELSESFRADRAG_MAX,
  JOBFRADRAG_PCT,
  JOBFRADRAG_BUND,
  JOBFRADRAG_MAX,
  GRUNDSKYLD_BASE_ANDEL,
];

/** Rule cited for the grundskyld cap (not modelled: it needs last year's grundskyld for the property). */
export const GRUNDSKYLD_CAP_SOURCE = {
  name: "Den juridiske vejledning C.H.4.6.2 (stigningsbegrænsning, ESL § 45)",
  url: "https://info.skat.dk/data.aspx?oid=2395822",
  verifiedOn: "2026-11-18",
};

/**
 * Where a buyer finds the grundværdi of a home they do not own yet (no number, only a pointer). Read on 2026-11-23 in
 * a browser (the site answers HTTP 403 to plain fetches): "Søg på adresse, eller zoom ind og klik på en ejendom." and
 * "Værdien, der vises på en ejendom, er ejendomsværdien fra den nyeste vurdering. Skift i menuen for at se grundværdier
 * i stedet." No login needed for the map.
 */
export const GRUNDVAERDI_LOOKUP = {
  name: "Vurderingsstyrelsen: Se din offentlige ejendomsvurdering (Vurderingsportalen)",
  url: "https://www.vurderingsportalen.dk/se-din-ejendomsvurdering/",
  verifiedOn: "2026-11-23",
};

/**
 * 2027 information only. Nothing here is used in a calculation. Status read from Folketingets open data API
 * (oda.ft.dk, Sag 106031 and its Sagstrin) because ft.dk itself answered HTTP 403 to automated requests.
 * A step dated after `checkedOn` was only scheduled on that day and ends in " (på dagsordenen)"; a step on or before
 * `checkedOn` has happened and never does (tests/unit/l35-steps.test.ts). On a re-check, update `status`, `steps` and
 * `checkedOn` together.
 */
export const L35 = {
  number: "L 35",
  session: "2026-27",
  title:
    "Forslag til lov om ændring af dagtilbudsloven (Nedsættelse af forældrebetalingsandel og bedre vilkår for privatinstitutioner og private pasningsordninger m.v.)",
  caseUrl: "https://www.ft.dk/samling/20261/lovforslag/L35/index.htm",
  dataUrl: "https://oda.ft.dk/api/Sag(106031)",
  // Sagsstatus 32 "2. beh./Direkte til 3. beh.", written out.
  status: "2. behandling afsluttet, direkte til 3. behandling",
  // Re-read on 2026-11-25: Sag statusid 32 (opdateringsdato 2026-11-24T14:30); Sagstrin "2. behandling" 2026-11-24
  // statusid 39 "Behandlet/Direkte til 3. beh.", "3. behandling" 2026-12-03 statusid 13 "På dagsorden".
  checkedOn: "2026-11-25",
  steps: [
    { date: "2026-10-07", label: "Fremsat" },
    { date: "2026-10-20", label: "1. behandling, henvist til udvalg" },
    { date: "2026-11-18", label: "Betænkning afgivet" },
    { date: "2026-11-24", label: "2. behandling, direkte til 3. behandling" },
    { date: "2026-11-24", label: "Lovforslaget optrykt efter 2. behandling" },
    { date: "2026-12-03", label: "3. behandling (på dagsordenen)" },
  ],
  proposal: "Forældrenes andel af udgiften til dagtilbud nedsættes fra højst 25 % til højst 21,3 % fra 1. januar 2027.",
};

export const MINISTRY_SAVINGS = {
  publisher: "Børne- og Undervisningsministeriet",
  title: "Penge til flere ansatte og lavere forældrebetaling i dagtilbud er nu sendt afsted til kommunerne",
  url: "https://uvm.dk/aktuelt/nyheder/2026/januar/260121-penge-til-flere-ansatte-og-lavere-foraeldrebetaling-i-dagtilbud-er-nu-sendt-afsted-til-kommunerne",
  published: "2026-01-21",
  checkedOn: "2026-11-18",
  basis: "Gennemsnit pr. barn om året, efter søskende- og fripladstilskud, 2026-niveau, afrundet til nærmeste 100 kr.",
  rows: [
    { label: "Vuggestue", kr: 5000 },
    { label: "Børnehave", kr: 2200 },
    { label: "Dagpleje", kr: 4800 },
    { label: "Samlet for dagtilbud", kr: 3200 },
  ],
};
