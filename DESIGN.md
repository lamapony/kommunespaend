# Kommunespænd: design tokens

Studio family: calm, official-data, phone-first (same family as Lønspænd, own accent and wordmark).

## Layout decision (one layout, no variants)
One column on phones, in reading order: question → two kommuner → household → result. On wide screens the
inputs sit in a sticky left column (5/12) and the result scrolls on the right (7/12), so changing an input
updates the figures in view. Chosen over a wizard (too slow for a 10-second answer) and over a dashboard grid
(cards chopped into equal boxes hide which line drives the total). Left aligned throughout; numbers right aligned
in tabular figures so kroner line up.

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

The two kommune names appear **once**, in a sticky header above the result column (colour square, name, 4 px rule
in the kommune colour), lined up with the two columns of every row. No per-card legends. On wide screens the form
column is sticky too; when it is taller than the window it scrolls until its bottom is in view, then sticks.

Phone bottom bar (fixed, appears when the total panel is out of view): before any input, below `lg`, a prompt with a
verb button "Skriv løn" that focuses the first income field; with an answer, the balanced answer sentence beside
"Se summen" (two lines at 375), with an amber ruled "Ikke alt er med" over it when the sum is incomplete. `html` has
`scroll-padding-bottom: 6rem` so a focused field scrolls clear of the bar. "Byt om" ends the "To kommuner" heading row.

Kommune page: one card per topic in the order Skat, Pasning, Normering (Pasning spans two rows on wide screens).
Each ranked row has a lavest-højest strip (dot = the kommune, inset by its radius; 2 px ink tick = hele landet when
it is on the same basis), and one key per card instead of "lavest/højest" under every strip.

## Colour (light only in v1)
| Token | Hex | Use | Contrast |
|---|---|---|---|
| `paper` | `#F2F5F4` | page background, cool mineral white | |
| `surface` | `#FFFFFF` | input panel, result panel | |
| `ink` | `#13201D` | text | 15.3:1 on paper |
| `muted` | `#4C5C58` | secondary text, source lines | 6.4:1 on paper, 7.0:1 on white |
| `line` | `#D3DDDA` | borders, axis | decorative |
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
