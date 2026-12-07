# Kommunespænd: the household model

Code: `src/lib/model.ts` (pure functions). Constants: `src/lib/constants.ts`. Tests: `tests/unit/model.test.ts`
(every case below is a test). Year: 2026 rules and 2026 StatBank periods (BOERN8: 2025).

The output is, per line, the yearly kroner in kommune A and in kommune B and the difference A − B. Lines where either
kommune has no published figure (`..`) are shown, flagged, and **left out of the total**; they are never treated as 0.

## 1. Kommuneskat and kirkeskat

Rates: PSKAT `KOM` (kommunal udskrivningsprocent) and `KIRKE` (kirkeskatteprocent), the fetched period
(latest StatBank year at or before `RULES_YEAR`).

Per adult, from yearly gross wage `g` (default mode):

| Step | Formula | Constant and source |
|---|---|---|
| AM-bidrag | `0,08 × g` | 8 %: [skat.dk, Am-bidrag](https://skat.dk/borger/am-bidrag) (AMBL § 1), verified 2026-11-18 |
| Personlig indkomst | `g − AM-bidrag` | |
| Beskæftigelsesfradrag | `min(0,1275 × g, 63.300)` | [skat.dk, Beskæftigelses- og jobfradrag](https://skat.dk/borger/fradrag/arbejdsrelaterede-fradrag/beskaeftigelses-og-jobfradrag) (LL § 9 J), verified 2026-11-18 |
| Jobfradrag | `min(0,045 × max(0, g − 235.200), 3.100)` | same page (LL § 9 K), verified 2026-11-18 |
| Skattepligtig indkomst | `personlig indkomst − beskæftigelsesfradrag − jobfradrag` | |
| Kommunalt grundlag | `max(0, skattepligtig − 54.100)` | personfradrag 54.100 kr.: [Skatteministeriet, beløbsgrænser 2025-2026](https://svmn.dk/tal-og-metode/satser/regulering-af-beloebsgraenser/beloebsgraenser-i-skattelovgivningen-der-reguleres-efter-personskattelovens-20-2025-2026) (PSL § 10), verified 2026-11-18 |

Both beskæftigelses- and jobfradrag are calculated on the AM base (the wage including AM-bidrag), per the SKAT page.

- Kommuneskat in a kommune = Σ(adults' grundlag) × `KOM` / 100.
- Kirkeskat = Σ(grundlag of adults marked as folkekirken members) × `KIRKE` / 100.
- Advanced mode: the user enters skattepligtig indkomst; only the personfradrag step applies.
- A typed amount above 0 whose grundlag is 0 (gross pay under about 68.265 kr., i.e. 0,7925 × pay ≤ 54.100) gives
  0 kr. in both kommuner. It is still counted as typed; after the field is left, the total says so and asks whether
  it is a monthly pay, with a link back to the field (`belowPersonfradrag`).

Simplifications (shown on screen): all income is wage income, no own pension contribution, no ATP, no other
ligningsmæssige fradrag (transport, union, interest). Unused personfradrag is not transferred between spouses.

## 2. Pasning (daycare and SFO)

Per child, the RES88 annual rate (kr., at 1 January, municipal and self-governing places, net of payment-free months):

| Care type | Series | Lunch series |
|---|---|---|
| Dagpleje 0-2 år | F47 (incl. lunch) | none |
| Vuggestue 0-2 år | F03 | F58 |
| Børnehave 3-5 år | F50 | F59 |
| SFO 6-9 år | F55 | none |

Lunch rule, from the mandatory RES88 footnote: a lunch cell of `0` means lunch is inside the ordinary rate (shown
"Indgår i taksten", counts as 0 kr.); `..` means not published (shown "Ikke offentliggjort", line left out of the
total). A care-type cell of `..` means the type does not exist in the kommune (shown "Findes ikke i kommunen", line
left out, and its lunch line too).

Pairwise rule: when one kommune publishes the lunch rate and the other does not, the lunch is left out on **both**
sides, so the row, its bar, the empty-state preview and the total all compare the takst only. The screen then says
"(kun takst)" and names the kommune that does not publish. The empty-state preview runs each care type through the
same `compare()` as a one-child household.

**Case 8. København vs Haderslev, one child in vuggestue.** København F03 50.064, F58 8.808; Haderslev F03 50.523,
F58 `..`. Lunch is out on both sides: 50.064 vs 50.523, København 459 kr. billigere (kun takst). Not "Haderslev
8.349 kr. billigere" (58.872 vs 50.523 would compare a full price with a base fee).

Exception (`unlike: "lunch-unlike"`): when one kommune's lunch cell is `0` (lunch inside its takst) and the other's is
`..`, "kun takst" would compare a takst **with** lunch to a takst that may be without it. Then the child is not
compared at all: both takster are shown as published, there is no bar and no "billigere", and the care and lunch
lines both stay out of the total. The row and the total panel say why ("I Fanø er frokost med i taksten, men
frokosttaksten for Haderslev er ikke offentliggjort, så taksterne dækker ikke det samme."). A published price opposite `..`
is still compared as takst only (case 8); `0` opposite `0` or a price is a full comparison (case 5).

**Case 9. Fanø vs Haderslev, one child in vuggestue (either side as A).** Fanø F03 37.103, F58 `0`; Haderslev F03
50.523, F58 `..`. Not compared; the total holds only the other lines (in the unit test, the kommuneskat line).

Bars: every row on screen (tax lines, a child's takst + frokost, grundskyld) uses one scale, the largest difference
a row **shows** (`barScale`). Scaling from the largest single model line clipped a care row whose takst and lunch
gaps add up (1.000 + 500 kr. drew as wide as 1.000 kr.).

Label on screen: "fuld takst før søskendetilskud og fripladstilskud". **Søskendetilskud is not implemented**: the
subsidy is calculated after økonomisk friplads and from the kommune's subsidy base, which RES88 does not publish
([baebm.dk, Søskendetilskud](https://baebm.dk/arbejdsomraader/dagtilbud/tilskud-og-foraeldrebetaling/soeskendetilskud/)).
No friplads calculation in v1.

## 3. Grundskyld (optional land value)

Promille: PSKAT `GRUND`; `data:check` asserts it equals EJDSK2 code 1 for every area.

`grundskyld = GRUND / 1000 × 0,80 × grundværdi`

The 80 % base: ejendomsskatteloven § 17, stk. 2, as stated in
[Den juridiske vejledning C.H.4.3.4.1](https://info.skat.dk/data.aspx?oid=2395756) (verified 2026-11-18): the tax
base is 80 pct. of the land value assessed for the previous year. Label: "for en ny køber, vejledende". The
stigningsbegrænsning ([C.H.4.6.2](https://info.skat.dk/data.aspx?oid=2395822): lowest of full grundskyld and last
year's plus 4,75 %) and the permanent skatterabat for pre-2024 owners need the property's own history and are not
modelled. The forskudsopgørelse is the real figure for a named home.

## 4. Normering

BOERN8 children per adult (2025), shown for both kommuner, never converted to kroner and not in the total.

## 5. 2027

No 2027 price is computed. The 2027 box quotes L 35's status from Folketingets open data and the Ministry's
published average savings (uvm.dk, 21 January 2026), each with link and date.

## Regneeksempler (hand-computed; each is a unit test)

Cells as published (PSKAT 2026): København 23,39 / 0,80 / 5,10; Frederiksberg 24,50 / 0,50 / 3,10.

**Case 1. One adult, 500.000 kr. gross, not a member, København vs Frederiksberg.**
AM-bidrag 40.000 → personlig indkomst 460.000. Beskæftigelsesfradrag 12,75 % × 500.000 = 63.750 → capped 63.300.
Jobfradrag 4,5 % × (500.000 − 235.200) = 11.916 → capped 3.100. Skattepligtig 460.000 − 63.300 − 3.100 = 393.600.
Grundlag 393.600 − 54.100 = 339.500. København 339.500 × 23,39 % = 79.409,05 kr.; Frederiksberg × 24,50 % =
83.177,50 kr. Difference A − B = −3.768,45 kr. (København is 3.768 kr. cheaper).

**Case 2. 200.000 kr. gross.** AM 16.000 → 184.000. Beskæftigelsesfradrag 25.500. Jobfradrag 0 (below 235.200).
Skattepligtig 158.500. Grundlag 104.400.

**Case 3. Advanced mode, skattepligtig 400.000 kr., 23,39 % vs 26,30 %.** Grundlag 345.900. 345.900 × 2,91 % =
10.065,69 kr.

**Case 4. Two adults, 500.000 kr. each, both members.** Grundlag 339.500 each, 679.000 together. Kirkeskat
København 679.000 × 0,80 % = 5.432 kr.; Frederiksberg × 0,50 % = 3.395 kr. Difference 2.037 kr. If only one adult is
a member: København 339.500 × 0,80 % = 2.716 kr.

**Case 5. One child in vuggestue, København vs Fanø (RES88 2026).** København F03 50.064 + F58 8.808; Fanø F03
37.103, F58 `0` (lunch included). Care line 12.961 kr., lunch line 8.808 kr., total 21.769 kr. (Fanø cheaper).

**Case 6. Dagpleje + børnehave, København vs Fanø.** Fanø F47 is `..`: the dagpleje line shows "Findes ikke i
kommunen" and is excluded. Total = børnehave (27.996 − 25.971) + København's børnehave lunch 9.936 vs Fanø 0 =
11.961 kr.

**Case 7. Grundværdi 2.000.000 kr.** Base 1.600.000. København 5,10 ‰ → 8.160 kr.; Frederiksberg 3,10 ‰ →
4.960 kr. Difference 3.200 kr.

## Tax year
The constants in `src/lib/constants.ts` are verified for one income year, `RULES_YEAR` (2026). PSKAT rates for any
other year are refused: `npm run data:check` stops with an explicit message, a unit test fails, and
`src/lib/data.ts` throws at build time. A new PSKAT year therefore needs every constant re-verified (value, `year`,
`verifiedOn`) and `RULES_YEAR` bumped before the data can ship.

`npm run data` asks each table for the latest period at or before `RULES_YEAR`. StatBank added 2027 to PSKAT and
EJDSK2 on 2 December 2026; that period stays out until `RULES_YEAR` moves. When `RULES_YEAR` is bumped, the weekly
refresh follows it, including whatever year comes after.

## Import integrity
The StatBank CSV parser rejects rows with a different column count from the header, empty area or series codes,
and repeated area/series pairs. A truncated row is an import error, not an unpublished figure; a duplicate cell
must not overwrite an earlier value, even if that value is zero or missing. An explicitly empty value cell still
means missing, as does `..`. These guards run during `npm run data`, before the affected table is written.

## Amounts typed by the user
`parseKr` reads the whole field as a Danish amount: digits, optional thousand groups with `.` or a space, optional
`,dd` øre or the whole-kroner mark `,-`, optional `kr.`/`DKK` before or after (`kr. 480.000,-`). Anything else (a minus sign, `500,000.00`, letters) is invalid: the field shows an
amber message, the total panel names the field, and the amount is left out. It is never re-read as another number.

## Kendte begrænsninger
- Private institutions and private pasning (not in RES88).
- Økonomisk friplads and søskendetilskud (many families pay less than the full rate).
- Mid-year fee changes (RES88 is the rate at 1 January).
- Grundskyld: stigningsbegrænsning and pre-2024 skatterabat; ejendomsværdiskat (state tax) is out.
- Skatteloft: the PSL § 19 ceiling can cut mellemskat where the municipal rate is above 25,06 % and income is in
  the mellemskat base; not modelled.
- BOERN8 is measured where the institution is, and is a year older than the fees.
- Periods after `RULES_YEAR` stay unfetched until the constants for that year are re-verified. PSKAT and EJDSK2
  already publish 2027; RES88's latest period is still 2026.
