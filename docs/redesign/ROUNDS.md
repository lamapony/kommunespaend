# Kommunespænd: redesign rounds

The loop for each round:
1. Screenshot every key page at 375, 768 and 1440 px (`.orchestra/shots/<round>/before|after`, not committed).
2. A separate critic subagent, briefed as a strict senior product designer, scores each page 1-10 on hierarchy,
   typography, spacing, colour, mobile and trust/clarity of numbers, and lists the top issues.
3. Fix the top 3-5 issues, then re-screenshot and re-score.

This repeats up to 4 times per round. The critic is given the fixed taste rules in `CLAUDE.md` so it does not
propose breaking them.

Pages: `home-empty` (`/`, nothing typed), `home-filled` (2 adults, incomes, church, vuggestue + børnehave, land value),
`home-missing` (Fanø vs Haderslev, filled: lunch included vs not published), `kommune-kbh`, `kommune-fanoe`
(missing care types, a published 0,0), `metode`, `404`.

## Round 1 (2026-11-20, PR #5)

### Overall score per page
| Page | Before | It. 1 | It. 2 | It. 3 | After |
|---|---|---|---|---|---|
| home-empty | 6 | 7 | 8 | 8 | **8** |
| home-filled | 6 | 7 | 8 | 8 | **8** |
| home-missing | 6 | 7 | 7 | 8 | **8** |
| kommune-kbh | 6 | 7 | 7 | 8 | **8** |
| kommune-fanoe | 5 | 7 | 7 | 8 | **8** |
| metode | 6 | 6 | 7 | 7 | **8** |
| 404 | 5 | 8 | 8 | 8 | **8** |

Final sub-scores (hierarchy / type / spacing / colour / mobile / trust):
- home-filled 8/8/8/8/8/9
- home-missing 8/8/8/8/7/9
- kommune pages 8/8/8/8/8/8
- metode 8/8/8/7/7/9
- 404 8/7/8/7/8/–

The target of 8.5 was not reached in this round. It stopped after the 4th iteration, the most a round allows.

### What the critic found, and what changed
| Iteration | Top issues | Fix |
|---|---|---|
| 1 | Kommune page headlined the vuggestue/børnehave takst while the comparator shows takst + frokost (two different "prices" for the same kommune) | The kommune page now leads with takst + frokost and ranks on that figure. Kommuner without a published lunch rate rank "efter takst alene". The comparison with hele landet says "Taksten alene", because DST publishes no national lunch figure |
| 1 | Metode tables clipped sideways at 375 | Tables stack one block per row on phones, with a label line per cell |
| 1 | The signature bar was the weakest element (8 px track, 1 px axis, muted sentence) | 12 px track, 2 px ink axis that overhangs the track, sentence in ink with the amount in 600 |
| 1 | Kommune names repeated in every card | One sticky names header over the results, lined up with the row columns |
| 1 | Desktop: empty column beside the results, bottom bar off the grid, metode/404 off the grid, floating footer | Sticky form column (bottom-aligned when taller than the window), bar on the container, all pages on the 6xl grid, footer pinned |
| 1 | Missing data looked different on each page; "–" next to a published 0,0 | One amber left-rule note everywhere; "Findes ikke i kommunen. Danmarks Statistik viser 0,0." |
| 1 | Title, label and figure within 3 px of each other | Row labels 15/600, block titles 28 from `sm` up |
| 2 | Names header glued to the answer card | Normal gap, no negative margin |
| 2 | Kommune lunch rows invited comparing takst + frokost with the national takst | The national line names its basis; one note per block |
| 2 | Care sub-lines broke mid-phrase at 375 | Two short lines ("takst X" / "+ frokost Y") |
| 2 | Phone bar read like a footnote | 17 px sentence, amount 600 |
| 3 | Missing-state sub-lines still wrapped | A published lunch 0 reads "inkl. frokost" in the narrow columns (audited like "Indgår i taksten"); "ikke offentliggjort" no-wrap |
| 3 | Kommune lunch rows five lines tall | Age line only, "Taksten alene: ..." |
| 3 | Strip dot hung off the track at rank 1 | Positions inset by the dot radius |
| 3 | Metode long with no navigation | "På denne side" contents |
| 4 | Metode stacked source cell started a line with a comma; chevron-only phone bar (no verb); contents box wider than the text; strip key promised a tick some rows lack | "Kontrolleret" column; quiet "Se summen"; box capped at 60ch with the heading names; key says "hele landet, hvor der er et landstal" |

### Not design, same round
- Source lines carry the DST "opdateret" date.
- `sitemap.xml` `lastModified` comes from the source data dates.
- L 35 re-checked live, and its reading dates now come from constants.
- BreadcrumbList JSON-LD on kommune pages.
- A `<noscript>` note on `/`.
- The 404 page links to the comparator, the list of 98 and the method page.

See `docs/STATUS.md`.

### Checks at the end of round 1
- No horizontal overflow on any page at 375, 768 or 1440.
- e2e passes: 35 tests, including axe, tap targets, reflow at 320 and the figure audit (30 pairs, 693 figures, 25
  missing cells, 0 mismatches).
- `npx impeccable detect` finds 0 issues on `/`, a kommune page and `/metode`.
- Lighthouse with a real domain configured: 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe` and `/metode`. On the
  default domain SEO is 66, which is only `is-crawlable`, the deliberate noindex.
- Inventory re-checked (`INVENTORY.md`, round check): no route, control, figure or source line dropped.

### For round 2 (from the final critic pass)
1. Metode constants on phones run to about 7 lines per row. Put the value right-aligned on the title line.
2. The kommune strip key takes 3 lines at 375. Label the first strip's ends "lavest"/"højest" instead of the
   sentence.
3. The metode contents box leaves "Privatliv" alone on a row. Use 3 columns from 640 px, or inline links.
4. The phone bar still wraps to 2 lines at 375 for long names. The "billigere om året" wording is fixed, so look
   at the layout.
5. Older open items: `docs/brand/A-mark-on-dark.svg` is identical to `A-mark.svg`, and the transparent 32/64 px
   favicons are under 3:1 on dark tabs (both need the original brand pack; Dima).

## Round 2 (2026-11-20, PR #6): core flow (home and the result screen)

Scope: `/` only, in three states: `home-empty`, `home-filled`, `home-missing` (pages as defined above). Kommune pages,
metode and 404 were not changed, so they were not re-scored. One critic (a separate subagent briefed as a strict
senior product designer with a data-journalism background) scored all passes, with the fixed taste rules from
`CLAUDE.md` as constraints. It scored harder than round 1's critic: its "before" scores on round 1's final screens
are 6 / 7 / 6, where round 1's critic ended at 8 / 8 / 8.

### Overall score per page
| Page | Before | It. 1 | It. 2 | It. 3 | After (it. 4) |
|---|---|---|---|---|---|
| home-empty | 6 | 6 | 6 | 6.5 | **7** |
| home-filled | 7 | 7 | 7.5 | 8 | **8** |
| home-missing | 6 | 7 | 7 | 7.5 | **7.5** |

Sub-scores, before → after (hierarchy / type / spacing / colour / mobile / trust):
- home-empty 5/7/6/7/5/7 → 7/7/7/7/7/7
- home-filled 6/7/6/8/6/6 → 8/8/7/8/7/9
- home-missing 6/7/6/7/6/5 → 7/7/7/7/7/8.5

The 8.5 target was not reached. The round stopped after the 4th iteration, the most a round allows. Two small
carry-over items (below) were fixed after the last score and were not re-scored.

### What the critic found, and what changed
| It. | Top issues | Fix |
|---|---|---|
| 1 | **Rows did not add up**: kirkeskat 2.863 vs 1.790 kr. stated as "1.074 kr. billigere"; the line differences summed to 4.030 against a headline of 4.029 | Each kommune's yearly line amount is rounded to whole kroner once, in the model; differences, "I alt" and the total are sums of shown figures (unit test: every line and total adds up; `docs/MODEL.md` "Whole kroner") |
| 1 | Missing state: the 40 px headline claimed "Fanø er 811 kr. billigere om året" while the children were left out | When anything typed is not in the sum, the sentence ends with what it covers: "... om året i skat og grundskyld" (panel and phone bar) |
| 1 | Headline said Frederiksberg is cheaper, the first row said København, nothing in between | New table "Hvor forskellen kommer fra" under the answer |
| 1 | Care cells printed the same takst twice (main figure and "takst X") when lunch added nothing | Main figure is then the published takst itself; the cell underneath shows only the lunch |
| 1 | Phone bar wrapped beside "Se summen" | Sentence column + "Se summen" column |
| 2 | Breakdown asked for signed arithmetic (one amount column mixing both directions) | Two columns "Billigere i <A>" / "Billigere i <B>", each amount in the cheaper kommune's column, "I alt billigere" per column, "Forskel" net |
| 2 | Panel order: totals between the claim and how it is built | Answer → breakdown → "I alt i <kommune>" → scope line → amber notes |
| 2 | Missing state: "50.523 kr." over "frokost ikke offentliggjort" read as a lunch price | Cells say "takst" / "takst, inkl. frokost"; the missing lunch rate is an amber ruled line |
| 2 | Phone screen one was all preamble; "Byt om" took a row | "Byt om" off its own row |
| 3 | Breakdown ignored the children left out; three column systems at 1440 | Left-out rows listed in amber; from 640 px the amount columns are the panel halves (names header grid) |
| 3 | Nested left rules in excluded care rows | The amber lunch note sits under the column, after the kommune rule |
| 3 | Net line weakest in the table | Hairline above the subtotal, 2 px ink only above "Forskel", 17/600 in the kommune colour; "I alt i ..." down to 15/600 |
| 3 | "Byt om" read as part of Kommune B; empty phone state had no cue where the answer appears | "Byt om" ends the heading row; empty-state phone prompt |
| 4 | Left-out cell lined up with nothing; underlined phrase in the prompt that did not go where it said; phone lede 4 lines; bar could cover a focused field | Left-out rows say so in the label cell; verb buttons "Skriv løn" / "Skriv jeres løn" focus the first income field; one-sentence lede on phones; `scroll-padding-bottom` |
| after | Left-out line wrapped in the label column; "Ikke alt er med" without the amber rule | The left-out row spans the table; the note has the 4 px amber rule (not re-scored) |

Declined, with reasons: reordering the phone column (kommuner → total → husstand) would make the visual order differ
from the DOM and focus order, or split the total from the sticky names header; the phone bar already keeps the live
answer in view. Rows leading with the difference sentence: kept figures before the bar so the two column figures
read as the terms of the difference under them (the sentence moved up to 17 px instead). Replacing the panels with
rule-bordered sections: the panels are the shared family look with Lønspænd. Shortening the long amber note in the
total panel: "Se summen" lands there, so it keeps the full reason.

### Checks at the end of round 2
- Lint 0, typecheck 0, unit 80 passed (1 new), build ok, e2e 37 passed (2 new tests: the breakdown adds up to the headline and
  matches each row's bar sentence; the phone prompt focuses the first field and the bar carries the live answer;
  plus a check that the missing-state headline names its scope and the breakdown lists the left-out child). Audit:
  30 pairs, 693 figures, 25 missing cells, 0 mismatches.
- No horizontal overflow on `/` at 375, 768 or 1440 in any of the three states.
- `npx impeccable detect http://localhost:<port>/` returns no findings.
- Lighthouse, built with a real-looking `NEXT_PUBLIC_SITE_URL`: 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe` and
  `/metode`.
- Inventory re-checked (`INVENTORY.md`, round 2 row): nothing dropped.

### For round 3 (from the final critic pass)
1. Each excluded child still carries two amber notes (the lunch cell note and the row sentence). Merge into the
   row's one plain sentence, so each child has a single amber block under both columns.
2. On a phone with two adults and two children the household card is about 1.100 px; consider a `<details>`
   "Flere valg: kirkeskat, skattepligtig indkomst" for the church and "Avanceret" options (same DOM order), then
   measure whether people tap "Se summen".
3. Round 1 leftovers still open: metode constants on phones, kommune strip key on 3 lines, metode contents
   "Privatliv" orphan, and the brand-pack items for Dima.

## Round 3 (2026-11-21, PR #7): secondary pages, accessibility, consistency

Scope: kommune pages, metode and 404, then accessibility (contrast, focus, forced colours, reduced motion), a
performance check and a consistency pass across all pages, home included. The same critic setup as round 2 (one
separate subagent, a strict senior product designer with a data-journalism background, the taste rules as fixed
constraints) scored the "before" screenshots of round 2's final build and every iteration after.

### Overall score per page
| Page | Before | It. 1 | It. 2 | It. 3 | After (it. 4) |
|---|---|---|---|---|---|
| 404 | 6 | 7 | 7.5 | 8 | **8** |
| metode | 6.5 | 7.5 | 8 | 8 | **8** |
| kommune-kbh | 7 | 8 | 7.5 | 8 | **8** |
| kommune-fanoe | 7 | 7.5 | 7.5 | 8 | **8** |
| home-empty | 7 | 7.5 | 7.5 | 7.5 | **7.5** |
| home-filled | 7.5 | 8 | 8 | 8 | **8** |
| home-missing | 7.5 | 8 | 8 | 8 | **8** |

After sub-scores (hierarchy / type / spacing / colour / mobile / trust): 404 8/8/7.5/8/8/–; metode 8/7.5/8/7.5/8/8.5;
kommune pages 8/8/7.5/8/7.5/8.5; home-empty 7.5/7.5/7/7.5/7.5/7; home-filled 8/8/7.5/8/7.5/8.5; home-missing
8/7.5/7.5/8/7.5/8.5. The 8.5 target was not reached; the round stopped after the 4th iteration, the most a round
allows. The critic's closing note: "I found no place on any page where a figure, a bar or a strip contradicts the
sentence next to it." Two small items were fixed after the last score and were not re-scored (last row below).

### What the critic found, and what changed
| It. | Top issues | Fix |
|---|---|---|
| 0 (own audit) | Field borders (`line`, 1.4:1) fail WCAG 1.4.11; forced colours erase every bar, strip dot, tick and the picked "Voksne" option; normering 0,0 nested the amber rule inside the kommune rule | `field` token (#768682, 3.8:1) on kroner fields and selects; forced-colours CSS: `data-mark` marks redrawn in CanvasText, panels and the primary button get an edge, chosen states use Highlight (e2e test); the 0,0 cell is the column's amber note only |
| 1 | Kommune lunch rows: "58.872 kr." over "Taksten alene: 2.873 kr. over landets takst" did not add up | "Taksten 50.064 kr. er 2.873 kr. over landets takst (47.191 kr.)" |
| 1 | Normering on kommune pages had no rank or strip and "under/over" without direction | Strip + rank (a 0,0 for a care type that does not exist is left out), "1,0 færre børn pr. voksen end hele landet" |
| 1 | Strip track invisible (1.1:1), key on 3 lines, 13-line pasning note | Muted end caps; first strip names its ends "lavest"/"højest"; note cut to two sentences + "Sådan placerer vi" (the rest moved to metode `#placering`) |
| 1 | Primary action in four styles, teal CTA and teal focus ring blur the kommune pair | One ink primary button (`BTN_PRIMARY`) on kommune page, 404 and home; 3 px ink focus ring |
| 1 | Metode: 7 lines per constant on phones, dates repeated in every row, contents box read row-wise, orphan "Privatliv", three right edges | Value on the title line; "Alle satser kontrolleret ..." / "Alle tabeller hentet ..." captions while the dates agree; ordered list in columns, sticky rail from lg; one measure; 1.386; "Celler (heraf mangler)"; API linked; BOERN8 footnote folded |
| 1 | 404 had no primary action and no way to recover from a mistyped kommune address | "Find en kommune" combobox, ink button, paths kept on one line |
| 1 | Home: two amber blocks per left-out child; breakdown header ran past its column | One amber sentence per child with the missing cell inside it; names may wrap |
| 2 | **Strip dot disagreed with the label for tied ranks** ("15. højeste" drawn at the low end of a 9-place tie) | `rankOf` returns the middle of the tie group; unit test |
| 2 | Header link wrapped at 375 after the current-page style; 404 paths in a third typeface; finder below the button; titles differ from home; breakdown name hyphenated | Same weight + 2 px rule, nowrap; Public Sans 600 paths, finder first; years on home titles; names 13/600 on phones, no hyphenation; ink "Skriv løn" on the phone bar |
| 3 | "Samme som hele landet" with dot and tick apart (tick used the low end of the tie); wide ties labelled with one place | National tick uses the same tie rule (e2e: equal means same position); ties wider than 3 name their span "40.–74. laveste" |
| 4 | 28 px "Pasning 2026: forældrebetaling om året" ran to 3 lines two-up at 768; a span across the middle called "højeste" | "<Topic> <year>" titles with what is measured underneath; "40.–75. af 97 fra lavest (delt plads)" |
| after | Two stacked muted lines under some titles; metode tie example did not match the pages' wording | One muted line under each title; example in the pages' own format (not re-scored) |

Declined, with reasons: grouping the five Skattestyrelsen rows on metode (each constant keeps its own source link on
its row); a lighter border on the 404 finder (`field` is the accessible border for every text field); visually
smaller contents rows on metode phones (would break the 44 px tap targets); the household card height on phones
(carried to Next: a disclosure for church and advanced options needs usage data first, as round 2 said).

### Checks at the end of round 3
- Lint 0, typecheck 0, unit 81 passed (1 new: tie position), build ok, e2e 41 passed (4 new: forced colours on the
  comparator and a kommune page, 404 axe + finder, strips agree with their sentences). Audit unchanged: 30 pairs, 693
  figures, 25 missing cells, 0 mismatches.
- No horizontal overflow on any page at 375, 768 or 1440 (screenshot script check); axe 0 serious/critical on `/`
  (3 states), 2 kommune pages, metode, 404 and the open combobox; tap targets ≥ 44 px.
- Forced colours checked in Chromium emulation (light and dark contrast themes): bars, strips, the chosen "Voksne"
  option, the highlighted list option and panel edges stay visible. Reduced motion: no transitions, animations or
  smooth scrolling (there is no motion to remove).
- `npx impeccable detect` on `/`, `/kommune/fanoe` and `/metode`: 0 findings (metode measure narrowed to 40rem for a
  line-length finding).
- Lighthouse, built with a real-looking `NEXT_PUBLIC_SITE_URL`: 99 / 100 / 100 / 100 on `/`, `/kommune/fanoe`,
  `/kommune/koebenhavn` and `/metode` (LCP 2.0-2.2 s, CLS 0, TBT ≤ 10 ms). First-load JS unchanged at 103 kB shared.
- Inventory re-checked (`INVENTORY.md`, round 3 row): nothing dropped.

### For a next round (from the final critic pass)
1. Home-empty on phones is the weakest page (7.5): the household card is about 1.100 px. Test a `<details>` "Flere
   valg: kirkeskat, skattepligtig indkomst" in the same DOM order, with usage data.
2. Spacing scores 7-7.5 on every page; a spacing pass on the panels' internal rhythm is the next lever.
3. Older open items: brand-pack files (`A-mark-on-dark.svg` identical to `A-mark.svg`; dark-tab favicon contrast)
   need the original pack from Dima; dark mode stays under Next.

## All rounds: summary

Each round had its own critic pass. Round 2's critic scored harder than round 1's: on round 1's final screens it gave
6 / 7 / 6 where round 1 had ended at 8 / 8 / 8. Round 3 used round 2's critic setup. So the before/after pairs below
compare within a round; the starting score of each round is the honest baseline for that round.

| Page | Round 1 (before → after) | Round 2 (before → after) | Round 3 (before → after) |
|---|---|---|---|
| home-empty | 6 → 8 | 6 → 7 | 7 → 7.5 |
| home-filled | 6 → 8 | 7 → 8 | 7.5 → 8 |
| home-missing | 6 → 8 | 6 → 7.5 | 7.5 → 8 |
| kommune-kbh | 6 → 8 | not in scope | 7 → 8 |
| kommune-fanoe | 5 → 8 | not in scope | 7 → 8 |
| metode | 6 → 8 | not in scope | 6.5 → 8 |
| 404 | 5 → 8 | not in scope | 6 → 8 |

What the three rounds changed, in one line each:
- **Round 1 (audit and basics):** inventory and reference; the kommune page leads with what a household pays and
  ranks on it; one sticky names header; one look for missing data; freshness dates on every source line; SEO basics.
- **Round 2 (the answer):** figures that add up to whole kroner; the total explains itself ("Hvor forskellen kommer
  fra"); the headline never claims more than was compared; a calmer phone flow.
- **Round 3 (everything around it):** strips that agree with their sentences (ties, hele landet); normering ranked;
  one primary action style and an ink focus ring; forced-colours support and 3:1 field borders; metode and 404
  rebuilt for phones and for recovery; the same block titles on every page.

Every round kept every figure, source line, control and state (`INVENTORY.md` round checks), the audit stayed at 0
mismatches, and Lighthouse stayed at 99 / 100 / 100 / 100. The 8.5 target was not reached in any round.
