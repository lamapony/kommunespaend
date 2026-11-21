# Kommunespænd: product design system (v2)

Read this before every UI change. It is the product's own system, built from the reader tasks (`TASKS.md`), five live
references of the same job (`REFERENCE.md`) and the decisions that rounds 1-3 kept getting right or wrong
(`ROUNDS.md`). Tokens and component specs that were already settled live in the root `DESIGN.md` (colour, type,
spacing, logo) and `CLAUDE.md` § taste (fixed product decisions); this file says how to compose pages with them and
what to refuse. When the three disagree, `CLAUDE.md` § taste wins, then this file, then the root `DESIGN.md`.

Order of competing goals: (1) preserve the facts, their sources and their gaps; (2) make the reader's question, the
answer and its evidence immediately clear; (3) only then brand, composition and detail.

## 1. The reader's job
A household choosing between two kommuner, mostly on a phone, wants one trustworthy yearly kroner figure for the costs
that depend on the kommune, and to see what it is made of. Second job: one kommune's position among the 98.

- **Strongest supported answer:** "<Kommune> er <kr.> billigere om året[ i <what is in the sum>]".
- **Evidence that makes it credible:** each line with both kommuners' figures, the signed bar, the published cells
  (rates, takst, frokost) and a source line with the DST update date.
- **Caveats that could change it:** simplified tax (no pension, befordring, renter, skatteloft), full takst before
  tilskud, grundskyld for a new buyer, missing cells left out.
- **Audit path:** `/metode` (steps, constants with sources, tables with dates, limits), the kommune pages.

## 2. Composition (chosen in v2 round 1: variant A "Parret øverst")

### Home / result
DOM order = phone reading order:
1. H1 "Hvilken kommune er billigere for jer?" and one lede line saying what "billigere" covers.
2. **"To kommuner"**: the two pickers side by side, in the two columns every row below uses (panel padding, 12 px
   gap), "Byt om" at the end of the heading row. The pair is the head of the comparison.
3. **"Forskel om året"**: the answer directly under the pair. Before input: the one thing the published rates settle
   for any income ("Kommuneskatten er lavere i <A> end i <B>.") and the verb button "Skriv jeres løn". After input:
   the answer sentence, "Hvor forskellen kommer fra", "I alt i ...", what the sum covers, amber notes, and a source
   cue naming the tables it is computed from with their update dates and "Sådan regner vi".
4. **"Jeres husstand"**: the form. From 1024 px it is the sticky left column (5/12), so typing updates the answer in
   view on the right.
5. **"Tallene bag summen"** (group heading, 2 px ink rule): Skat, Pasning, Grundskyld as white panels.
6. **"Uden for summen"** (group heading): Normering and "Billigere pasning fra 2027?" outlined on paper, so they can
   never read as part of the number.
7. "Alle 98 kommuner" disclosure.

From 1024 px: household left (rows 1-3, sticky), pair / answer / evidence right (7/12). A fixed names bar (teal and
plum halves on the result-column grid) appears at the top only while a result element is under the top edge and the
pair panel is out of view; it never takes layout space. The phone bottom bar keeps the live answer in view while the
household is typed below it.

Why this composition (task walks in `ROUNDS.md`): on a phone the answer moved from about 1.300-1.650 px down to
about 400 px, inside the first screen; changing kommune B updates the sentence right under the picker (T5); the
first screen states a relationship for the pair before anything is typed (T3).

### Kommune page (chosen in v2 round 2: variant A "Én kolonne")
One kommune among 98: H1, lede, one primary button "Sammenlign <kommune>" in the first viewport, a one-line contents
("På siden: Skat · Pasning · Normering", links only, no figures), one key line ("● <kommune> | hele landet, hvor der
er et landstal."), then one column of cards Skat, Pasning,
Normering. From 640 px each row is two columns, what the kommune has (label, figure, published cells; 2 parts) |
where that puts it (strip, place, hele landet; 3 parts), so every strip on the page starts and ends at the same x.
The first strip of each card names its ends. The variant with a rank index under the lede (B) lost: it restated
every place at the row's weight and pushed the strips that prove them out of the phone's first screen (`ROUNDS.md`).

### Metode, 404
Metode: H1, lede, "Kort fortalt" (three steps and each table's DST update date, link to `#kilder`), contents, then
sections with anchors; constants show their source on its own line under the name. 404: own title ("Siden findes
ikke"), noindex, one sentence, a finder, one primary action; the list link opens the closed list.

## 3. Component rules
- **Answer sentence:** 28/600 phone, 40/600 desktop; the cheaper kommune named in its colour and in words; the amount
  in 600 tabular figures; scope at the end when something typed is not in the sum. Never a signed number.
- **Pair panel:** two comboboxes with 2 px kommune-colour borders, 15 px below 640 px, 17 px above; long names end in
  an ellipsis; the list opens under its own field (B anchored right) and may be wider than the field.
- **Row (PairRow):** label 15/600, then two columns with a 2 px kommune rule, main figure 20/600, cells 15 muted under
  it, then the signed difference bar with its sentence. A missing cell is an amber ruled note under its column.
- **Signed difference bar:** 12 px track, 2 px ink axis overhanging, teal left / plum right, one scale per screen
  (`barScale`), sentence names the cheaper kommune.
- **Group heading:** 20/600 with a 2 px ink rule above and one 15 px muted line under it. Only two groups exist:
  "Tallene bag summen" and "Uden for summen".
- **Block:** "<Topic> <year>" title (20 phone / 28 from 640 px) with one muted line saying what is measured; source
  line last, always visible. In the sum: white panel with the one panel shadow. Outside the sum: 1 px `line` border on
  paper, no shadow.
- **Source line:** 13 px muted, "Kilde: Danmarks Statistik, <TABLE> (link), <period>, opdateret <date>." The answer
  panel's cue: "Regnet ud fra Danmarks Statistik, <TABLE> <period> (opdateret <date>) ... Sådan regner vi".
- **Buttons:** one primary style (ink fill, 48 px, `BTN_PRIMARY`), one secondary (ink outline, `BTN_SECONDARY`: "Byt
  om", "Tilføj barn", "Fjern"). Verbs only.
- **Panel labels:** "Forskel om året" is a 15/600 muted label on purpose: the answer sentence under it is the panel's
  voice. The other panels ("To kommuner", "Jeres husstand") use 20/600 headings.
- **Breakdown rows** link to their evidence row (`#row-<line>`), so the audit path is one tap from the sum.
- **Same kommune twice is impossible:** picking the other side's kommune swaps the pair; a link with one kommune, the
  same one twice, a zero-padded code or a slug is rewritten to the pair on screen.
- **Fields:** `field` border (3.8:1), 48 px, label above, hint under the label without a closing full stop where it
  is a fragment, "(valgfri)" in the label. Bad input is amber and named in the total.
- **Missing data:** amber text with a 4 px amber left rule, everywhere, one block per left-out row. In the
  breakdown a left-out row gives only the gist ("Taksterne dækker ikke det samme (frokost), se Pasning.", or the
  short missing-type sentence); the full reason with the audited missing cell is the row's own sentence.
- **Phone answer bar:** shows when the answer sentence (not the whole panel) is out of view below the names bar, so it
  is there while the household is typed. The answer panel's scope line names the care basis ("pasning til fuld takst
  før tilskud") when a child is in the sum.
- **Header:** "Metode og kilder" shortens to "Metode" below 360 px, so nothing overflows at 320; it wraps under
  enlarged text.
- **Normering rows** (outside the sum, no bar) say the direction in words: "<kommune> har færre børn pr. voksen".
  A normering figure for a care type RES88 says does not exist carries the note that the tables are different years.
- **Kommune page places** read "<n>. laveste|højeste af <m>"; a tie of 2-3 adds "(delt plads)"; a wider tie names its
  span ("40.–75. laveste af 97"), counted from the low end when it crosses the middle. Care rows with lunch compare
  "Taksten alene" with hele landet (no national lunch figure).

## 4. Tokens (summary; full table in the root `DESIGN.md`)
- Colour: paper `#F2F5F4`, surface `#FFFFFF`, ink `#13201D`, muted `#4C5C58`, line `#D3DDDA`, field `#768682`,
  kommune A `#0A6B5C`, kommune B `#80366F`, warn `#7A4B00` on `#FFF4DC`. Light only.
- Type: Public Sans 400/600, self-hosted; sizes 13, 15, 17, 20, 28, 40; tabular figures for numbers.
- Spacing: 4 px base (4, 8, 12, 16, 24, 32, 40, 48, 64); panels pad 16 / 24; result groups 40 apart, blocks 24.
- Radius: fields 10, panels 16. One shadow, on white panels only. No gradients, no blur (the fixed bars are opaque
  since v2 round 2).

## 5. Data-honesty rules (observable)
1. Every published figure on screen is a `Fig` with `data-figure="<TABLE>:<area>:<series>"`, inside a block whose
   source line names that table; the e2e audit compares each with `data/statbank`.
2. Every computed kroner amount is the model's whole-kroner line amount; every difference and total is a sum of
   shown amounts (unit + e2e tests).
3. A missing cell says "Findes ikke i kommunen" or "Ikke offentliggjort" in amber and leaves the sum; the headline
   then ends with what it covers.
4. Constants only in `src/lib/constants.ts`, each with source and checked date on `/metode#satser`.
5. No figure without a visible source line and date; the answer panel names the tables it uses.
6. Never compute 2027 prices; L 35 is shown as a bill with its status date.
7. Like with like: lunch left out on both sides when one side does not publish it ("kun takst"); not compared at all
   when one takst includes lunch and the other kommune's lunch rate is unknown.

## 6. Reject generated-design reflexes
The critic fails a page that shows any of these:
- A centred hero with a tagline, then a card grid.
- Metric boxes or stat cards as the main result instead of one sentence and its breakdown.
- A card inside a card, or a border added to fix weak hierarchy.
- Pills or badges for ordinary metadata (years, tables, "vejledende").
- Decorative charts; a bar that is not a difference on the screen's one scale; legends instead of direct labels.
- Colour as the only carrier of meaning (direction, missing, cheaper); a favourable number painted green.
- Identical silhouettes for blocks that answer different questions (in the sum vs outside it).
- The same claim restated at equal weight in a second summary, chart or card.
- Gradients, glows, glass, ornamental shadows, dark mode by default, Inter.
- Tiny muted prose carrying a qualifier the answer depends on.
- A narrow table floating in a wide column, or a wide table crushed into broken words.
- Ordering blocks by the result (largest first): typing would move the page.

## 7. Named anti-patterns from rounds 1-3 (observable checks)
| Name | What it looked like | Rule now |
|---|---|---|
| Setup before argument | Phone first screen was H1 + form; the answer 1.300+ px down | The answer panel comes right after the pair, before the household, in DOM order |
| Figures that do not add up | 2.863 − 1.790 stated as 1.074 | Whole kroner once in the model; sums of shown amounts |
| Headline claims more than was compared | "Fanø er 811 kr. billigere" with children left out | Scope at the end of the sentence |
| Legend per card | Kommune names repeated in every block | Names once: the pair panel, then the fixed names bar |
| Two prices for one thing | Kommune page led with takst, comparator with takst + frokost | Lead with what the household pays everywhere |
| Strip disagrees with its sentence | Tied rank drawn at the low end of its group | Middle of the tie group; hele landet uses the same rule |
| Teal action | Primary button and focus ring in kommune A's colour | Ink primary, 3 px ink focus ring |
| Everything looks like the number | Normering and 2027 panels identical to the blocks in the sum | Two groups; outside-the-sum blocks outlined on paper |
| Answer without a source | Only the detail blocks had source lines | Answer panel source cue with tables and dates |
| Index that restates (v2 r2) | A rank list under the kommune H1 repeating each row's place at the same weight | Contents links only; each claim once, next to the strip that proves it |
| Prompt that ignores input (v2 r2) | "tilføj et barn" with a child already added; "mangler i den ene kommune" when both lack it | Prompts follow what is typed; left-out lines give the row's own reason |
| Tables that seem to disagree (v2 r2) | "Findes ikke i kommunen" (RES88 2026) beside a dagpleje ratio (BOERN8 2025) | A note naming the two tables and years |
| One kommune twice (v2 r2) | `?a=101&b=101` showed "samme" in both columns | Swap on pick; rewrite such links |
| Message that moves the next tap (v2 r2) | A half-typed amount flagged on blur pushed "Tilføj barn" 52 px | The message waits for the tap's click and the control in use keeps its place |

## 8. Checks before a UI change ships
- Screens at 375, 768, 1440 (`.orchestra/shots/<round>/`), no horizontal overflow, tap targets ≥ 44 px, reflow at 320,
  no overflow at 768 with 200 % text.
- Typing or tapping never moves the page (fixed bars only; no block re-ordering; amber messages reserve no jump on
  blur).
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` (audit 0 mismatches, axe 0
  serious/critical, forced colours).
- Lighthouse on `/` ≥ 0.9 in every category (built with a real-looking `NEXT_PUBLIC_SITE_URL`).
- Walk `TASKS.md` T1-T8 and record the scores in `ROUNDS.md`.
