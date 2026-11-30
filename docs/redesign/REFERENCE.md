# Kommunespænd: design reference

## Main reference: ONS Design System (Office for National Statistics, UK)
`https://service-manual.ons.gov.uk/`, stylesheet `https://cdn.ons.gov.uk/sdc/design-system/74.0.0/css/main.css`
(read 2026-11-20).

Why this one: it is the design system of a national statistics office, built for the same job as ours, which is
publishing official figures to the public so they can be trusted, read on a phone and traced to a source. It is
calm and typographic, it has no decoration, and it treats tables, numbers and source notes as the main content.
It is not Danish government styling. Kommunespænd is an independent tool ("ikke en myndighed"), so we take
**rules** from it, not its look (no ONS blue, no ONS components).

We keep our own identity: the approved two-square mark, teal for kommune A and plum for kommune B, mineral paper,
Public Sans, and the shared family look with Lønspænd (see `DESIGN.md` and `CLAUDE.md` § taste).

## Rules taken from its CSS
1. **Prose stops at about 42rem.** `max-width:42rem` is the most common width rule in the stylesheet (14 uses).
   It is the measure for running text. For us that means intros, notes and metode paragraphs stay at or under
   `max-w-2xl` (42rem) or `60ch`, while figure blocks can use the full column.
2. **Few sizes, generous line heights, numbers right aligned.** Body runs at 1–1.125rem. Headings step through
   1.25 / 1.5 / 1.75 / 2.25 / 3rem with line heights of 1.25–1.75 (`line-height:1.75` is the most common value).
   Numeric table cells are `text-align:right` (`.ons-table__cell--numeric`). For us: our six sizes stay (13, 15,
   17, 20, 28, 40). Row labels move down to 15/600 and block titles up to 28 on wider screens, so title, label and
   figure no longer sit within 3px of each other. Kroner stay right-aligned or column-aligned with tabular figures.
3. **Spacing is vertical rhythm on one rem scale, and colour carries meaning.** `margin-bottom` uses
   0.5 / 0.75 / 1 / 1.25 / 1.5 / 2 / 2.5 / 3 / 4 / 5rem (each about 115 uses), with almost no ad-hoc values. Text is
   near-black (`--ons-color-black: #222`), there is one brand colour with tints, and greys are used for borders.
   Every other colour is semantic (errors, focus). For us: the 4px scale in `DESIGN.md` stays, and colour is used
   only for kommune identity (teal/plum) and for missing or bad data (amber). No other accents.

## How round 1 applied it
- Kommune names appear once, in a sticky header, instead of in every card. Colour now marks identity, not
  decoration.
- Row label, figure and block title are three distinct steps (15/600, 20/600, 20→28).
- Metode tables become one block per row on phones instead of scrolling sideways. This follows the reference's rule that tables and numbers are the main content, so they must be readable on a
  phone.
- Missing data looks the same everywhere: an amber left-rule note, never a dash or a zero.

## ks-story-home references (2026-11-30)

The scoped home addition uses three live references, inspected as HTML because local Chromium is blocked:
- https://lonspaend.dk: national story after the answer, then method, privacy and about in the same scroll.
- https://www.dst.dk/da/Statistik/emner/oekonomi/offentlig-oekonomi/skatter-og-afgifter: scope and year beside each figure, source access alongside the evidence.
- https://service-manual.ons.gov.uk/: public-statistics reading and audit paths; existing ONS-derived typography retained.

Product rules extracted from them are in docs/redesign/DESIGN.md, using this project's approved tokens.
