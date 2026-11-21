# Kommunespænd: design tokens

Studio family: calm, official-data, phone-first (same family as Lønspænd, own accent and wordmark).

Composition, page rules and the "reject generated-design reflexes" list: `docs/redesign/DESIGN.md` (v2). This file
keeps the settled tokens and component specs.

## Layout decision (v2 round 1: variant A "Parret øverst", chosen over the v1 workbench by the task walks)
DOM order is the phone reading order: question → "To kommuner" (the two pickers side by side, in the two row columns)
→ "Forskel om året" (the answer, directly under the pair) → "Jeres husstand" → "Tallene bag summen" (Skat, Pasning,
Grundskyld) → "Uden for summen" (Normering, Pasning 2027, outlined on paper). On wide screens the household form is the
sticky left column (5/12) and the pair, answer and evidence stack on the right (7/12), so changing an input or a
kommune updates the answer in view. Chosen over the v1 layout (kommuner and household in one form before the answer)
because on a phone the answer moved from about 1.300-1.650 px down into the first screen, and over a wizard or a
dashboard grid for the reasons v1 gave. Left aligned throughout; numbers right aligned in tabular figures.

The memorable element is the **signed difference bar** on each line: a 12 px track with a 2 px ink centre axis
that overhangs it, teal to the left when kommune A is cheaper, plum to the right when kommune B is cheaper, scaled
to the largest line; the sentence under it is ink with the amount in 600. Everything else is quiet.

**Total panel** (round 2), in this order: the answer sentence (40/600 on desktop; when something the household typed
is not in the sum it ends with what the amount covers, "... billigere om året i skat og grundskyld"); the table
"Hvor forskellen kommer fra" (one line per row asked about, each amount in the column "Billigere i <kommune>" where
that line is cheaper, a row left out of the sum says so in amber in its label cell, then "I alt billigere" per column
and "Forskel" under a 2 px ink rule, 17/600 in the cheaper kommune's colour; from 640 px the two amount columns are the
halves of the panel, the same grid as the names header and the rows; shown when two or more rows are listed); "I alt
i <kommune>" per kommune with the kommune rules (15/600); what the sum covers; amber notes.

The two kommune names appear **once**: the pair panel is the column head at the top; once it has scrolled away, a fixed
names bar (colour square, name, 4 px rule in the kommune colour) shows over the result column while the answer or the
evidence is under the top edge, lined up with the two columns of every row. Fixed, so it never moves the page. No
per-card legends. The sticky form column keeps its bottom 96 px above the window edge, clear of the answer bar.

Phone bottom bar (fixed, appears when the total panel is out of view): before any input, below `lg`, a prompt with a
verb button "Skriv løn" that focuses the first income field; with an answer, the balanced answer sentence beside
"Se summen" (two lines at 375), with an amber ruled "Ikke alt er med" over it when the sum is incomplete. `html` has
`scroll-padding-bottom: 6rem` so a focused field scrolls clear of the bar. "Byt om" ends the "To kommuner" heading row.

Kommune page (v2 round 2): one key line under the lede ("● <kommune> | hele landet. Hver streg går fra den laveste til
den højeste kommune."), then one column of cards in the order Skat, Pasning, Normering, each titled "<Topic> <year>"
with a 15 px muted line saying what is measured. From 640 px every row has two columns: label, figure and published
cells (2 parts) | strip, place and the comparison with hele landet (3 parts), so all strips on the page start and end at the
same x; each card's strip column has one "lavest / højest" head. On phones the rows stack and the first strip of a
card names its ends. Each ranked row, normering included, has a lavest-højest strip (dot = the kommune, inset by its
radius; 2 px ink tick = hele landet when it is on the same basis; 2 px muted end caps). Places read "<n>. laveste|højeste
af <m>", a tie of 2-3 adds "(delt plads)", a wider tie names its span ("40.–75. laveste af 97"; across the middle it
counts from the low end). A 0,0 for a care type that does not exist is left out of the normering ranking; a normering
figure for a care type RES88 says does not exist carries a note that the tables are different years.

## Actions and focus (round 3)
- One primary action style on every page (`BTN_PRIMARY` in `src/components/ui.ts`): ink fill, white text, 48 px.
  Teal and plum stay reserved for kommune A and B, so an action never reads as one of the pair. Secondary actions:
  ink outline (`BTN_SECONDARY`).
- Focus ring: 3 px ink, 2 px offset (a teal ring on the plum kommune B field read as kommune A).
- Header nav marks the current page (`aria-current`, 600, no underline).

## Accessibility modes (round 3)
- Forced colours (Windows contrast themes): panels and the primary button get a 1 px CanvasText edge; the data marks
  drawn as backgrounds (difference bars, axis, strip dot and tick, key swatches, kommune squares) carry `data-mark`
  and are redrawn in CanvasText (tracks as a CanvasText outline); the picked "Voksne" option and the highlighted list
  option use Highlight. The logo keeps its colours (SVG fills). Amber notes keep their 4 px rule, in CanvasText.
- Reduced motion: no transitions, animations or smooth scrolling. There is no motion to begin with.

## Colour (light only in v1)
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `paper` | `#F2F5F4` | page background, cool mineral white | |
| `surface` | `#FFFFFF` | input panel, result panel | |
| `ink` | `#13201D` | text | 15.3:1 on paper |
| `muted` | `#4C5C58` | secondary text, source lines | 6.4:1 on paper, 7.0:1 on white |
| `line` | `#D3DDDA` | borders, axis | decorative |
| `field` | `#768682` | form field borders (kroner fields, selects, the neutral finder) | 3.8:1 on white, 3.5:1 on paper (WCAG 1.4.11) |
| `ka` | `#0A6B5C` | kommune A (teal) | 6.4:1 on white |
| `kb` | `#80366F` | kommune B (plum) | 7.9:1 on white |
| `ka-soft` / `kb-soft` | `#E2F1EE` / `#F4E6F0` | chip and bar backgrounds | |
| `warn` | `#7A4B00` on `#FFF4DC` | missing / excluded notes (amber text, left rule) | 7.4:1 on white, 6.8:1 on soft |

## Logo
The approved Recraft mark, direction A (two adjoining squares, teal then plum), approved 18.11.2026. Originals in
`docs/brand/` (mark, on-dark twin, reference lockup, 512 px raster). Header: the same paths inline as SVG with the viewBox
cropped to the drawing, 32 × 16 px, fills from `ka` / `kb`, next to live "Kommunespænd" text (never the outlined lockup).
Favicons: `public/icon.svg` (the pack favicon; on a dark browser theme it sits on a paper tile, because teal and plum fall
under 3:1 on a dark tab), `favicon-32.png`, `favicon-64.png`, `favicon.ico` (the two PNGs, `node scripts/favicon-ico.mjs`),
`apple-touch-icon.png` (180). OG card: `node scripts/og.mjs`.

## Spacing
4 px base: 4, 8, 12, 16, 24, 32, 48, 64. Panels pad 16 (phone) / 24 (desktop). Tap targets ≥ 44 px.

## Type (Public Sans, self-hosted via next/font; tabular figures for numbers)
Six sizes, ratio about 1.25:
| Token | px / line height | Use |
|---|---|---|
| `xs` | 13 / 18 | source lines, footnotes, strip keys |
| `sm` | 15 / 22 | labels, secondary text, comparator row labels (600) |
| `base` | 17 / 26 | body, inputs, phone total bar |
| `lg` | 20 / 28 | block headings on phones, row figures (600) |
| `xl` | 28 / 34 | page H1 on phones, total figure, comparator block headings from `sm` up |
| `2xl` | 40 / 46 | page H1 and total figure on desktop |

Weights: 400 body, 600 headings and figures. Sentence case everywhere, no all-caps labels.

## Radius and elevation
Inputs and chips 10 px, panels 16 px. One shadow on panels only. No gradients.
