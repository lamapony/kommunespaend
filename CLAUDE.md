# Kommunespænd

Static Danish open-data tool. See README.md (commands), PRODUCT.md (brief), DESIGN.md (tokens), docs/MODEL.md
(model), docs/STATUS.md (verification log). Data honesty rules: every figure from data/statbank via
`npm run data`, a source line on every block, missing stays missing, constants only in src/lib/constants.ts.

## taste
- Own identity inside the studio family: teal for kommune A, plum for kommune B. The pair of colours *is* the
  brand; the wordmark is two adjoining squares in those colours before "Kommunespænd". No Lønspænd cobalt.
- Logo: the approved Recraft mark (direction A, two adjoining squares, approved 18.11.2026, originals in docs/brand)
  is the mark everywhere (header, favicons, OG card), always next to live Public Sans text, never the outlined wordmark.
- Cool mineral paper (#F2F5F4), not warm cream; ink is green-black, not pure black.
- Public Sans (civic, open, tabular figures), self-hosted from src/app/fonts (no font service at build or run time). One family, two weights (400, 600).
- Main figure on a care row is what the household pays (takst + frokost); the published cells sit underneath, so the figures add up to the sentence.
- Kommune page: position among 98 on one shared lavest-højest strip, not per-row bars with different scales.
- One memorable element: the signed difference bar per line. No hero illustration, no gradients, no stat-card kit.
- Copy: plain Danish, sentence case, verbs on buttons. Say "billigere/dyrere om året" rather than "+/-".
- Sign convention on screen: always name the cheaper kommune in words; never rely on a minus sign or colour alone.
- Missing data looks different (amber note), never like a zero.
- Source line is small and muted but always visible, never behind a tooltip.
- Light theme only in v1 (fewer contrast pairs to verify); dark mode is listed under Next.
- Like with like: when a part of a price (lunch) is missing in one kommune, leave it out on both sides and say what
  was compared ("(kun takst)"), so the row figures, the bar and the total always add up to the same sentence.
- When "kun takst" is not like with like either (lunch inside one takst, the other kommune's lunch rate unknown), don't
  compare that child: both published takster, no bar, no "billigere", and one plain sentence saying why.
- One bar scale per screen, from the differences the rows show (a care row is takst + frokost), so bar widths can be
  compared across rows.
- Kommune names once per result screen, in a sticky header aligned with the row columns; never a legend per card.
- Kommune page care rows lead with what the household pays (takst + frokost) and rank on that same figure among
  kommuner that publish both; hele landet has no lunch figure, so the national comparison says "Taksten alene" and
  the strip has no national tick there. Lunch not published in this kommune: takst, "kun takst", rank "efter takst alene".
- One look for missing data everywhere: amber text with a 4 px amber left rule. No dash glyph next to a published 0,0.
- Source lines carry the date Danmarks Statistik last updated the table ("opdateret ..."): the freshness cue.
- Figures add up exactly: each kommune's yearly line amount is rounded to whole kroner once (in the model), and every
  difference and total is a sum of those shown amounts (round 2: 2.863 − 1.790 was stated as 1.074).
- The total explains itself: under the answer, "Hvor forskellen kommer fra" puts each row's amount in the column of
  the kommune where it is cheaper ("Billigere i ..."), both columns add up, the net is "Forskel". Rows left out of the
  sum are listed there too, in amber. No signed numbers, no colour-only direction.
- The headline never claims more than was compared: when something typed is not in the sum, the sentence ends with
  what it covers ("... om året i skat og grundskyld"), on the panel and on the phone bar.
- Care cells always say what the figure is ("takst", "takst, inkl. frokost"); the same amount is never printed twice
  in one cell; a missing lunch rate is an amber ruled note under the column, after the kommune rule (rules never nest).
- Empty state gives a verb, not only an instruction ("Skriv jeres løn" focuses the first field).
- Round reference: ONS Design System rules (docs/redesign/REFERENCE.md); rules only, never its look.
- Bad input is amber like missing data, names the field in the total, and is never re-read as another number. The
  message shows while typing once the text can no longer become an amount (no layout jump on blur under a tap).
- One primary action style on every page: ink fill (`BTN_PRIMARY`). Teal and plum belong to kommune A and B only, so
  neither the primary button nor the focus ring (3 px ink) is teal.
- Form field borders use `field` (#768682, 3.8:1), never `line`: a field's edge must pass WCAG 1.4.11.
- Forced colours: every data mark drawn as a background carries `data-mark` and is redrawn in CanvasText; chosen
  states that were only a fill use Highlight. No figure's picture may vanish in a contrast theme.
- A strip agrees with its sentence: tied values sit at the middle of their tie group, hele landet uses the same rule
  (equal values meet), and a tie wider than 3 names its span ("40.–74. laveste af 97").
- Same block, same title and size on every page: "<Topic> <year>" with one 15 px muted line under it saying what is measured and how to read it (never two stacked muted lines) ("Pasning 2026" / "Forældrebetaling om året").
- A row left out of the sum has one amber block: the missing cell sits inside that sentence, not in a second note.
- v2: read `docs/redesign/DESIGN.md` before UI work; walk `docs/redesign/TASKS.md` and score tasks, never one beauty number.
- The pair heads the result: "To kommuner" sits directly above the answer, its pickers in the two row columns; on a
  phone the answer comes before the household form (DOM order = reading order).
- Before anything is typed, the answer panel still says one thing the rates settle ("Kommuneskatten er lavere i ...").
- The answer carries its own source cue: the tables it is computed from, their update dates, "Sådan regner vi".
- Two evidence groups only: "Tallene bag summen" (white panels) and "Uden for summen" (outlined on paper).
- A left-out row: the breakdown gives the gist ("Taksterne dækker ikke det samme (frokost), se Pasning."); the full
  reason with the missing cell is said once, in the row's own amber sentence.
- No jump under a tap: in one column, the control being used keeps its screen position when the answer above changes.
- Kommune page: one column; from 640 px each row is figure | strip, so all strips share one x; contents links under
  the button, never a second list of ranks (v2 r2: an index restating each place lost to the plain column).
- The pair is never one kommune twice: picking the other side's kommune swaps them; odd links are rewritten.
- Prompts follow what is typed (no "tilføj et barn" once a child is added); a left-out line says its own reason.
- When two DST tables seem to disagree (RES88 2026 "findes ikke" vs a BOERN8 2025 ratio), say which tables and years.
- Fixed bars are opaque (no blur); the page ends above the bottom bar, focus never lands under the names bar.
