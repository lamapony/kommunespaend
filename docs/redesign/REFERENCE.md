# Kommunespænd: design references

Redesign v2 (2026-11-21) replaces the single-reference rule of rounds 1-3 with five live references that do the same
reader job: compare places for a household, or publish official figures so a citizen can trust and trace them. We take
**rules and composition patterns** from them, never their look. Kommunespænd keeps its own identity (the approved
two-square mark, teal for kommune A and plum for kommune B, mineral paper, Public Sans; see `DESIGN.md` here and
`CLAUDE.md` § taste).

Read live on 2026-11-21 unless noted. One more candidate, the NYT Upshot rent-or-buy calculator, could not be read
(the site refuses automated fetches), so nothing is taken from it.

## 1. ONS: Design System and Explore local statistics (UK national statistics office)
`https://service-manual.ons.gov.uk/` (CSS read 2026-11-20, rounds 1-3) and
`https://www.ons.gov.uk/explore-local-statistics/indicators/gross-disposable-household-income-per-head`.

Same job: official figures per local area, read by the public on a phone.
- Prose stops at about 42rem; numbers right aligned in tabular figures; few type sizes, generous line height (round 1).
- Colour is semantic: one brand colour, greys for borders, other colours only for meaning (errors, focus).
- "Data source:" is a bold label line with a linked publisher and a publication date, repeated under each chart. The
  caption names the set being compared ("lower tier/unitary authorities, 2024").
- Page order goes from the picture to the exact figures: map, chart, table, then "About these estimates" and "Get the
  data". The audit material is complete but comes after the reading.
- **Taken:** source + date as a visible line under every figure block; caption names the comparison set ("af 98",
  "blandt kommuner, der har offentliggjort begge"); explanation after evidence.
- **Not taken:** ONS blue, masthead, mega-menu, components.

## 2. GOV.UK Design System: question pages
`https://design-system.service.gov.uk/patterns/question-pages/` (and `https://www.gov.uk/childcare-calculator`).

Same job: a citizen types facts about their household into a public service.
- Labels say what to type; hints are one short sentence without a full stop at the end; optional fields say
  "(optional)" in the label, never an asterisk.
- Buttons are verbs, aligned left.
- One question per page is their rule for long services. We deliberately do not take it: our answer must update
  live beside the inputs (a 10-second answer, see `TASKS.md` T1/T5), so the household stays one short form.
- **Taken:** "Grundværdi (valgfri)", verb buttons ("Skriv jeres løn", "Tilføj barn", "Sammenlign <kommune>"),
  left-aligned actions, hints under the label.
- **Not taken:** the crown masthead, one-question-per-page flow, Continue buttons.

## 3. Our World in Data: grapher pages
`https://ourworldindata.org/grapher/life-expectancy`.

Same job: one figure, its source and freshness, with a full audit trail for the sceptical reader.
- A short inline citation sits in the header of the figure; the long citation (retrieved on, retrieved from, how to
  cite) is folded in `<details>` sections below.
- The source block is a definition list: data source, unit, date range, last updated, next expected update.
- **Taken:** a short source line under every block (table, period, "opdateret <date>"), the long version on
  `/metode#kilder`; long footnotes folded in `<details>` (round 3, BOERN8); "the headline figure gets its own
  source cue" (v2: the answer panel names the tables it is computed from).
- **Not taken:** the donation call-out, the CC BY wording style, the chart/table tab chrome.

## 4. Numbeo: compare two cities
`https://www.numbeo.com/cost-of-living/compare_cities.jsp?country1=Denmark&city1=Copenhagen&country2=Denmark&city2=Aarhus`.

Same job, closest of all: pick two places, see the difference for a household.
- The headline is a direction sentence, not a signed number: "Cost of Living in Aarhus is 8.7% lower than in
  Copenhagen (excluding rent)", with its qualifier in the same sentence.
- A money sentence with an editable amount: "You would need around ... in Aarhus to maintain the same standard of life
  that you can have with ... in Copenhagen."
- Per-row table: item, city 1, city 2, difference; a "Reverse Order" control next to the two city names.
- Its weakness, which we avoid: the table switches to signed percentages ("+11.1 %") whose sign depends on the column
  order, while the headline says "lower" in words; freshness sits at the foot of the table.
- **Taken:** the answer as a sentence naming the cheaper place, with the scope inside it ("... i skat og
  grundskyld"); the swap control next to the pair, which heads the comparison; both places as column heads.
- **Not taken:** signed differences, ad chrome, "Add data" blocks.

## 5. NerdWallet: cost-of-living calculator
`https://www.nerdwallet.com/cost-of-living-calculator` (page partly truncated in the fetch; layout claims below rest on
the visible part and a summary).

Same job: two places and a household income in, a difference out.
- The two places are the column heads of every category table; categories come in a fixed order.
- The answer is a sentence leading into a number, then a qualifier line.
- **Taken:** fixed block order (never re-ordered by the result, so typing never moves the page); the pair as the head
  of every two-column comparison.
- **Not taken:** the product-catalogue navigation, advertiser disclosure, per-category percentage badges.

## What v2 round 1 applied from these
- The pair is the head of the result (Numbeo, NerdWallet): the "To kommuner" panel sits directly above the answer,
  its two pickers aligned with the two columns of every row below. Swap stays next to the pair.
- The answer is a direction sentence with its scope (Numbeo), placed before the household form on phones.
- The answer panel carries its own source cue (OWID, ONS).
- Blocks in the sum and blocks beside it are told apart by a section heading, so the reader sees what the number is
  made of (ONS page order: argument first, context and audit after).
- Labels, hints and verb buttons follow GOV.UK.

## Round 1 notes (kept)
Round 1 took three rules from the ONS Design System CSS (measure ~42rem, few sizes and right-aligned numbers, a rem
spacing scale with semantic colour). They still hold and are folded into `DESIGN.md`.
