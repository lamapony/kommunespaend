# Kommunespænd: status

_Last updated: 2026-11-21 (redesign round 3, track ks-redesign-r3, PR #7; rounds 1-2 PR #5/#6; earlier: ks-mvp #1, review fixes #2/#3, logo #4)._

## Done
- Scaffold mirroring the house blueprint: Next.js 15 App Router, `output: "export"` to `out/`, React 19, TypeScript
  strict, Tailwind 4, ESLint 9, vitest, Playwright + `@axe-core/playwright`, Node 22. Same npm script names.
- Data pipeline: `npm run data` (PSKAT, RES88, BOERN8, EJDSK2, all areas, latest period, Danish labels, footnotes,
  unit, `updated`) → `data/statbank/*.json` + `data/manifest.json`. `npm run data:check`. `npm run data:build` →
  `public/data/kommuner.json` (22.1 KB, 5.6 KB gzip).
- Model `src/lib/model.ts` + constants `src/lib/constants.ts` (source URL and verified date per constant), documented
  in `docs/MODEL.md`.
- Screens: `/` comparator, 98 `/kommune/[slug]` pages, `/metode`, Danish 404, header/footer with disclaimer.
- SEO: unique Danish titles and descriptions, canonical from `SITE_URL`, sitemap (100 URLs), robots (noindex until
  `NEXT_PUBLIC_SITE_URL` is a real domain), Open Graph with static `public/og.png`, JSON-LD `WebApplication` on `/`.
- CI (`ci.yml`) and weekly `data-refresh.yml` (opens a PR when period or `updated` changes; deploys nothing).
- Tests: unit (model hand cases, fetch parser, client build, manifest diff); e2e (comparator, figure audit over 30
  pairs + 6 kommune pages, axe, tap targets, reflow, privacy, static output, SEO tags).

## Verified live (2026-11-18)
| What | URL | HTTP | Result |
|---|---|---|---|
| PSKAT tableinfo | `https://api.statbank.dk/v1/tableinfo/PSKAT?format=JSON&lang=da` | 200 | active, updated 2025-12-02T08:00:00, `OMRÅDE` 104, `SKATPCT` KOM/KIRKE/GRUND, `Tid` 2007-2026 |
| RES88 tableinfo | `https://api.statbank.dk/v1/tableinfo/RES88?format=JSON&lang=da` | 200 | active, updated 2026-04-08T08:00:00, `OMRÅDE` 99 (no regions), `INSTITUTION` 14, `Tid` 2007-2026, mandatory footnote |
| BOERN8 tableinfo | `https://api.statbank.dk/v1/tableinfo/BOERN8?format=JSON&lang=da` | 200 | active, updated 2026-09-28T08:00:00, `KOMMUNEDK` 104, `PASKAT` 1/2/3, `Tid` 2023-2025 |
| EJDSK2 tableinfo | `https://api.statbank.dk/v1/tableinfo/EJDSK2?format=JSON&lang=da` | 200 | active, updated 2025-12-02T08:00:00, `OMRÅDE` 104, `SKATPRO` 1-4, `Tid` 2007-2026 |
| Data extracts | `POST https://api.statbank.dk/v1/data` (CSV, lang=da) | 200 | PSKAT 312 cells / 0 `..`; RES88 1386 / 698 `..`; BOERN8 312 / 0; EJDSK2 416 / 12 |
| Reuse terms | `https://www.dst.dk/da/Statistik/hjaelp-til-statistikbanken/api` | (cited in prep) | CC BY 4.0 equivalent with source named. Source line "Kilde: Danmarks Statistik" on every block |
| L 35 status | `https://oda.ft.dk/api/Sag?$filter=nummer eq 'L 35' and typeid eq 3` and `.../Sagstrin?$filter=sagid eq 106031` | 200 | Sag 106031, status id 19 = "Betænkning afgivet" (see below) |
| L 35 case page | `https://www.ft.dk/samling/20261/lovforslag/L35/index.htm` | 403 | Cloudflare block for automated requests; used Folketingets open data API instead |
| Ministry savings | `https://uvm.dk/aktuelt/nyheder/2026/januar/260121-…-sendt-afsted-til-kommunerne` | 200 | Vuggestue 5.000, Børnehave 2.200, Dagpleje 4.800, samlet 3.200 kr. per child per year, 2026-pl, after sibling and friplads subsidy |
| AM-bidrag 8 % | `https://skat.dk/borger/am-bidrag` | 200 | "en skat på 8 %" |
| Beskæftigelses-/jobfradrag 2026 | `https://skat.dk/borger/fradrag/arbejdsrelaterede-fradrag/beskaeftigelses-og-jobfradrag` | 200 | 12,75 %, max 63.300 kr.; job 4,50 % over 235.200 kr., max 3.100 kr. |
| Personfradrag 2026 | `https://svmn.dk/tal-og-metode/satser/regulering-af-beloebsgraenser/beloebsgraenser-i-skattelovgivningen-der-reguleres-efter-personskattelovens-20-2025-2026` | 200 | PSL § 10: 39.350 / 51.600 / 54.100 kr. |
| Grundskyld base 80 % | `https://info.skat.dk/data.aspx?oid=2395756` (C.H.4.3.4.1) | 200 | ESL § 17, stk. 2: 80 pct. of the previous year's grundværdi |
| Grundskyld cap | `https://info.skat.dk/data.aspx?oid=2395822` (C.H.4.6.2) | 200 | lowest of full grundskyld and last year + 4,75 % (not modelled) |

### L 35 (2026-27), verified status on 2026-11-18
Folketingets open data (Sag 106031, `opdateringsdato` 2026-11-18T10:44): **status "Betænkning afgivet"**. Steps:
fremsat 2026-10-07; 1. behandling 2026-10-20 (henvist til udvalg); udvalgsbehandling with deadlines 2026-11-04 to
2026-11-17; betænkning afgivet 2026-11-18; 2. behandling på dagsordenen 2026-11-24; 3. behandling på dagsordenen
2026-12-03. `lovnummer` is null: **it is a bill, not law**. Proposed entry into force 1 January 2027.

## Divergences from the prep notes (live data wins)
1. **L 35 status moved on.** ks-model.md (indexed text) says "1. beh. / henvist til udvalg". Live ODA on the same
   date shows the committee report was delivered (Betænkning afgivet, 2026-11-18). Dates for 2nd and 3rd reading match.
2. **ft.dk is 403, but oda.ft.dk is open.** The prep could not fetch ft.dk; Folketingets OData API answers 200 and is
   the source used for the status box.
3. **Income-tax illustration.** ks-model.md multiplies the rate gap by skattepligtig indkomst (2,91 % × 400.000 =
   11.640 kr.). Kommuneskat is charged after personfradrag, so the model uses (400.000 − 54.100) × 2,91 % = 10.065,69 kr.
4. **`suppressedDataValue` "0".** The blueprint fetch treats a cell equal to `suppressedDataValue` as missing. That
   would turn RES88 lunch `0` ("included in the rate") and BOERN8 `0,0` into missing. This pipeline uses CSV and
   treats only `..` as missing; a published 0 stays 0 (unit-tested).
5. **skat.dk/hjaelp/satser** renders its table client-side; the HTML had no values. Personfradrag was verified on the
   Skatteministeriet beløbsgrænser page instead. skm.dk URLs redirect to svmn.dk.
6. All other data claims in ks-data.md re-checked against the live extracts and matched: the 98 codes; PSKAT
   ranges (KOM 23,39-26,30, KIRKE 0,38-1,30, GRUND 3,10-17,70; Hele landet 25,05 / 0,87 / 7,58); the eleven 26,30
   kommuner; GRUND = EJDSK2 code 1 for all 104 areas; RES88 `..` lists (F47: Fanø, Haderslev, Helsingør, Hørsholm,
   Læsø; F03: Samsø; F58: Haderslev, Vordingborg; F59: Brønderslev, Haderslev, Ishøj, Vordingborg); F58 `0` × 22,
   F59 `0` × 9; F48 only Aarhus and Gentofte; BOERN8 `0,0` for Fanø, Helsingør, Læsø (dagpleje) and Samsø (0-2 år).

## Design loop (2 rounds, limit reached)
| Screen | Round 1 | Round 2 | Final (after round-2 fixes) |
|---|---|---|---|
| `/` comparator | 6/10 | 7/10 | 7/10 |
| `/kommune/[slug]` | 5/10 | 6/10 | 6/10 |
Target was 8.5. Open defects are listed in the PR. `npx impeccable detect` on `/`, a kommune page and `/metode`:
0 anti-patterns. axe: 0 serious/critical. Screenshots (not committed): `.orchestra/shots/r1-*` (before),
`r3-*` (after).

## Review fix pass (PR #2, 2026-11-18)
Second-opinion review of #1 (score 6/10). All five Top Issues confirmed in code and fixed, plus both nits:
1. Care rows: one pairwise calculation (from `compare()`) for preview, row, bar and total; lunch missing on one
   side means takst only on both sides, labelled "(kun takst)". København vs Haderslev added to the audit.
2. `parseKr` parses the whole input as a Danish amount or refuses it (amber message, field named in the total).
3. Live-data test expectations derived from `data/statbank`; explicit `RULES_YEAR` guard for a new tax year.
4. Refresh dry run back-dates the old manifest copy (`scripts/simulate-update.mjs`), not `data/manifest.json`
   (refined in the second pass below: no PR when there is nothing to propose).
5. `predev` and `pretypecheck` build the client data; CI no longer does it by hand.
Nits: PairRow keyed by side; description uniqueness checked. Also: missing-cell text wraps inside its column at
375 px; the total's sub line lists only what is in the sum.

## Not done / cut
- Sibling subsidy (søskendetilskud): not implemented. The rule is computed after friplads and against the
  kommune's subsidy base, which RES88 does not publish (ks-model.md §2); shown as a limit.
- Grundskyld cap and pre-2024 skatterabat: need property-specific history; shown as a limit, pointing to the
  forskudsopgørelse.

## Next (out of scope for this track)
- English version; share-card image; LinkedIn/Reddit drafts.
- Neighbour-pair SEO pages (needs an adjacency dataset), friplads calculator, private institution fees,
  ejendomsværdiskat, address/BBR lookup, 2027 scenario once RES88 2027 and the 2027 PSKAT period exist.
- Dark mode (tokens are light-only in v1).
- Domain, Cloudflare Pages project, `NEXT_PUBLIC_SITE_URL`, analytics decision: Dima.

## Second review fix pass (on PR #2, 2026-11-18)
Second-opinion review of #2 (score 7/10). All three Top Issues confirmed in code and fixed, plus both nits:
1. Lunch included (`0`) opposite lunch not published (`..`): the child is not compared (no bar, no "billigere", out
   of the total), both takster stay on screen with the reason. Real pairs: 21 kommuner with F58 `0` × Haderslev,
   Vordingborg; 9 with F59 `0` × Brønderslev, Haderslev, Ishøj, Vordingborg (where the care type exists). docs/MODEL.md
   case 9. Audit pair 563/510 added.
2. Refresh: `scripts/refresh-plan.mjs` proposes a PR only when `data/` changed in content. The fetch rewrites
   `fetchedAt`/`generatedAt` every run, so an unchanged fetch was never byte-identical: the dry run would have
   committed timestamps only and opened a PR that looked like a RES88 update. Now it reports "simulated" and opens
   none.
3. One bar scale for all rows, from the differences the rows show (`barScale`); the audit checks every bar's width
   against its stated amount on 30 pairs.
Nits: `500 DK` no longer flashes the error while typing; the wrap test takes its missing cell from the extract and
asserts the missing marker first.
Design loop (changed elements only, strict-designer critic): round 1 7/10, round 2 8.5/10. The round-2 copy points
(capital after the colon, "frokosttaksterne" when neither kommune publishes) are fixed. Open: bars have no minimum
scale, so a lone small difference fills half the track (the amount is always written next to it).
Tests: lint 0, typecheck 0, data:check ok, unit 79 passed, build 105 pages, e2e 33 passed (audit: 30 pairs incl.
563/510, 693 figures, 25 missing cells, 0 mismatches; every bar width matches its stated amount).

## Redesign round 1 (PR #5, 2026-11-20)
Inventory (`docs/redesign/INVENTORY.md`), reference (`docs/redesign/REFERENCE.md`, ONS Design System rules) and the
round log with critic scores (`docs/redesign/ROUNDS.md`).
- Live re-check 2026-11-20: L 35 (`oda.ft.dk/api/Sag(106031)`, HTTP 200) still statusid 19 "Betænkning afgivet",
  Sagstrin unchanged (2. behandling 2026-11-24, 3. behandling 2026-12-03). `L35.checkedOn` moved to 2026-11-20. The
  2027 box takes the reading dates from `L35.steps` (they were hard-coded in the component).
- Freshness: every source line now names the date Danmarks Statistik last updated the table; `sitemap.xml` has
  `lastModified` from those dates and the verified constants (never the build time).
- SEO: BreadcrumbList JSON-LD on kommune pages. Lighthouse (local, `out/`): with the default domain 98-99 / 100 /
  100 / 66 (SEO 66 is only `is-crawlable`, the deliberate noindex); built with a real-looking
  `NEXT_PUBLIC_SITE_URL`: 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe`, `/metode`.
- No-JS: a `<noscript>` note on `/` says which pair is shown and what does not work. 404 links to the comparator,
  the list of 98 and the method page.
- Kommune page care rows lead with takst + frokost and rank on it (consistency with the comparator's care rows).
- `E2E_PORT` overrides the Playwright port (several checkouts on one machine).
- Open from earlier reviews, not changed here: `docs/brand/A-mark-on-dark.svg` is byte-identical to `A-mark.svg`
  (a real dark export needs the original pack; nothing shipped uses it). `favicon-32/64.png` are transparent, so on a
  dark tab without SVG favicon support the mark sits under 3:1 (the approved PNGs were left as approved; the
  apple-touch icon has an opaque paper background).

## Redesign round 2 (PR #6, 2026-11-20)
Core flow (`/`). Round log with critic scores: `docs/redesign/ROUNDS.md` (home-empty 6 → 7, home-filled 7 → 8,
home-missing 6 → 7.5 on a stricter critic; 8.5 not reached in 4 iterations).
- Correctness: line amounts are whole kroner before any difference or total (`docs/MODEL.md` "Whole kroner"); the
  screen showed kirkeskat 2.863 vs 1.790 kr. as 1.074 kr. cheaper.
- Result screen: breakdown table "Hvor forskellen kommer fra" in the total panel, scoped headline when something is
  not in the sum, care cells that say "takst" and never print the same amount twice, verb buttons in the empty state,
  phone prompt bar before any answer, "Byt om" on the heading row.
- Tests: lint 0, typecheck 0, unit 80, build ok, e2e 37 (audit unchanged: 30 pairs, 693 figures, 25 missing, 0
  mismatches). Lighthouse 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe`, `/metode` (real-looking site URL).

## Redesign round 3 (PR #7, 2026-11-21)
Secondary pages, accessibility and consistency. Round log with critic scores and a summary of all three rounds:
`docs/redesign/ROUNDS.md` (404 6 → 8, metode 6.5 → 8, kommune pages 7 → 8, home 7-7.5 → 7.5-8; 8.5 not reached in 4
iterations).
- Correctness: on kommune pages a tied value's dot sat at the low end of its tie group while the label counted from
  the top; dots and the hele landet tick now use the middle of the group (`rankOf().pos`), and wide ties name their
  span. Unit and e2e tests.
- Accessibility: forced-colours support (marks, chosen states, panel edges; e2e), `field` border token at 3.8:1
  (WCAG 1.4.11), ink focus ring, reduced motion also stops smooth scrolling, header `aria-current`.
- Pages: kommune normering ranked with direction words; lunch rows name the takst they compare; metode contents
  rail, dates once, new `#placering`; 404 kommune finder.
- Tests: lint 0, typecheck 0, unit 81, build ok, e2e 41 (audit unchanged: 30 pairs, 693 figures, 25 missing, 0
  mismatches). Lighthouse 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe`, `/kommune/koebenhavn`, `/metode`.

## Redesign v2 round 1 (PR #8, 2026-11-21)
Task-first structure round (protocol approved by Dima on 21.11.2026). New `docs/redesign/TASKS.md`, `DESIGN.md`,
rewritten `REFERENCE.md` (five live references); two composition variants for home, winner A "Parret øverst" (pair
panel heads the result, answer directly under it, household after the answer on phones). Evidence grouped into
"Tallene bag summen" and "Uden for summen"; the answer carries its own source cue. Verified: lint, typecheck, unit 81,
e2e 41, audit 30 pairs / 693 figures / 25 missing / 0 mismatches, no overflow at 320-1440, no jump under a tap at 375
with and without native scroll anchoring, Lighthouse 99/100/100/100 on `/` and `/kommune/fanoe` (real-looking site
URL). Scores and remaining items: `docs/redesign/ROUNDS.md`.

## Redesign v2 round 2 (PR #9, 2026-11-21)
Review / fix round: five read-only checkers (consistency, mobile, states, live scenario with keyboard, launch), one
fix pass, then `baseline-ui`, `fixing-accessibility`, `fixing-motion-performance`. Kommune page restructured (one
column, figure | strip rows, one key per page, one rank phrasing); variant with a rank index lost. Metode gains
"Kort fortalt". Comparator: one kommune can no longer be compared with itself, prompts follow what is typed, focus
stays visible and clear of both fixed bars, breakdown rows link to their evidence. A normering ratio next to "Findes
ikke i kommunen" now names the two tables and years (RES88 2026, BOERN8 2025). Verified: lint, typecheck, unit 81,
e2e 46, audit 30 pairs / 693 figures / 25 missing / 0 mismatches, no overflow at 320-1440 and at 768 with 200 % text,
no jump under a tap, Lighthouse 99/100/100/100 on `/`, `/kommune/fanoe`, `/metode`. Scores: `docs/redesign/ROUNDS.md`.
