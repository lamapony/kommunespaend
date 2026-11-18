# Kommunespænd: design tokens

Studio family: calm, official-data, phone-first (same family as Lønspænd, own accent and wordmark).

## Layout decision (one layout, no variants)
One column on phones, in reading order: question → two kommuner → household → result. On wide screens the
inputs sit in a sticky left column (5/12) and the result scrolls on the right (7/12), so changing an input
updates the figures in view. Chosen over a wizard (too slow for a 10-second answer) and over a dashboard grid
(cards chopped into equal boxes hide which line drives the total). Left aligned throughout; numbers right aligned
in tabular figures so kroner line up.

The memorable element is the **signed difference bar** on each line: a centre axis, teal to the left when
kommune A is cheaper, plum to the right when kommune B is cheaper, scaled to the largest line. Everything else is
quiet.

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
| `xs` | 13 / 18 | source lines, footnotes |
| `sm` | 15 / 22 | labels, secondary text |
| `base` | 17 / 26 | body, inputs |
| `lg` | 20 / 28 | block headings |
| `xl` | 28 / 34 | page H1 on phones, total figure |
| `2xl` | 40 / 46 | page H1 and total figure on desktop |

Weights: 400 body, 600 headings and figures. Sentence case everywhere, no all-caps labels.

## Radius and elevation
Inputs and chips 10 px, panels 16 px. One shadow on panels only. No gradients.
