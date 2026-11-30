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

## ks-polish-20261130c: home national story

Chosen gap: ks-story-home, first open gap not covered by the 64 open drafts inspected. Base is latest main
890b2d0. Source: live home HTML (calculator, directory disclosure, footer only), recipe and gap list dated
2026-11-30. This is a focused addition, not a composition redesign of the calculator.

Composition: a single static rate distribution followed by endpoint links and short prose closes, preserving
the established rank-strip language. No alternative home/result redesign was needed for this scoped gap.
Root DESIGN.md and docs/redesign/DESIGN.md encode the recurring rules (no invented mean, preserve ties,
missing is no data, national ink is distinct from pair colours).

| Reader task | Before, live HTML | After, exported HTML | Browser score |
|---|---|---|---|
| First-screen path to compare | Question + form | Unchanged; new sections follow comparator | Blocked, not scored |
| National finding, year and coverage | Absent | Present with published min/max and every kommune mark | Blocked, not timed |
| Follow either endpoint to evidence | No national endpoints | All tied endpoints link to existing kommune pages | Static targets checked; clicks blocked |
| Method + limits without leaving home | Global footer link only | Short method close and full-method link | Static pass; browser blocked |
| Privacy + project identity on home | Footer sentence only | Dedicated short privacy and about closes | Static pass; browser blocked |

Five main-session review passes (independent checker launch failed):
- Consistency: existing Public Sans/tokens and neutral national data; no card kit or A/B colour misuse.
- Mobile: new prose has bounded measure, grid stacks below sm, SVG has responsive width, links min-height 44.
  Actual overflow, enlarged text, optical centering and screenshots remain unverified due to browser launch.
- States: helper tests cover null, zero, ties, equal and empty data; no new loading or input state.
- Live scenario: HTML audit confirms gap; export links and existing destination files checked. Pointer/keyboard blocked.
- Launch: purpose, metadata and existing sources retained; no new tracking, dependencies, storage or client component.

Fix pass: shortened national heading to reduce phone wrapping; gave SVG a single explicit aria-label (avoids
React title-child limitations in static export). Review against the full anti-slop guide retained the
existing product-specific design; new content has no entrance hiding, overlays, clipping, glows, gradients,
hover movement, placeholder figures or non-working faux controls. Pixel-level checks remain blocked.

Before paths intended: `.orchestra/shots/ks-story-home/before/{375,768,1440}.png`.
After paths intended: `.orchestra/shots/ks-story-home/after/{375,768,1440}.png`.
No screenshots were produced: Chromium fails with macOS MachPortRendezvousServer permission denied.
Lighthouse and browser e2e are blocked for the same reason. Do not treat this round as a passed visual gate.
