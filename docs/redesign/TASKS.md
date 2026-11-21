# Kommunespænd: reader tasks

Who opens the tool and what they must decide. The critic walks these on Playwright shots (375, 768, 1440) and a live
page, counts the steps and scrolls, and says where the answer was found. A task passes when the reader can state the
answer, with its qualifier, inside the time box. Written for redesign v2 round 1 (2026-11-21).

How to read the columns: **Lands on** is the first page. **Must decide / understand** is the answer the reader takes
away. **Executive path** is what a hurried reader should be able to read off (headings, the answer sentence, decisive
values). **Audit path** is where the exact figures, assumptions and sources live; it must stay reachable without
dominating the first read.

| # | Who | Lands on | Must decide / understand | Time box | Executive path | Audit path |
|---|---|---|---|---|---|---|
| T1 | A couple about to buy, choosing between København and Frederiksberg. Two incomes, one member of folkekirken. On a phone. | `/` | "How much more or less do we pay a year in the other kommune, and which one is cheaper?" | 45 s, incl. typing two incomes | Answer sentence "<Kommune> er <kr.> billigere om året" in view while or right after typing | Breakdown table, Skat block (rates, simplification note, `/metode#skat`), PSKAT source line |
| T2 | A family with a child in vuggestue and one in børnehave, moving for a job, comparing two suburbs. | `/` | "Which kommune is cheaper for our children's care, and by how much, before tilskud?" | 30 s after the kommuner are picked | Pasning rows: what the household pays per child (takst + frokost), the signed bar naming the cheaper kommune | Published takst and frokost cells under each figure, "fuld takst før tilskud" caption, RES88 source line |
| T3 | Someone who has not typed anything yet, just curious ("is it cheaper to live in Frederiksberg?"). | `/` | "Before I type anything: where do these two kommuner differ, and is it worth typing my pay?" | 10 s, first viewport only | First viewport says what the tool compares and shows a figure for the chosen pair, or says plainly what to type | Rate rows, care preview, normering further down |
| T4 | An international moving to Denmark, looking up one kommune ("how high is the tax in Gentofte?"). | `/kommune/<slug>` (from search) | "Is this kommune's tax / daycare high or low compared with the rest of the country?" | 15 s | Rank sentence and the lavest-højest strip for kommuneskat and the care types | Hele landet figures, notes, `/metode#placering`, source lines |
| T5 | The couple from T1 again, trying three different B kommuner after typing their household once. | `/` (filled) | "Which of these neighbours is cheapest for us?" | 20 s per extra kommune, no retyping | Change kommune B, read the new answer without scrolling back and forth | Same as T1 |
| T6 | A family comparing Fanø and Haderslev where data is missing (lunch included in one takst, unknown in the other; no dagpleje). | `/?a=563&b=510` (filled, one child in vuggestue) | "What is the difference, and what is NOT in that number?" | 30 s | Headline names what it covers ("... i skat"); the left-out child is named in amber in the breakdown | The child's row sentence with the missing cell, metode `#pasning` |
| T7 | A sceptical reader (journalist, kommune employee) checking a figure. | any page | "Where does this number come from, and how fresh is it?" | 20 s | Source line under every block: table, period, "opdateret <date>" | `/metode#kilder` (table, period, updated, fetched, links), `#satser` constants with source |
| T8 | Someone on a kommune page who wants to compare it with the neighbour. | `/kommune/<slug>` | "Take me to the comparison with this kommune already picked." | 10 s | One primary button "Sammenlign <kommune>" in the first viewport | The comparator with `?a=<code>` |

## Scoring (per page, per width)

The critic scores each key page on the rubric in `~/code/orchestra-1117/design/REDESIGN_ROUND_TEMPLATE.md`, as 0-10
per question, plus a pass/fail per task above:

1. First read: what the first viewport makes the reader remember (the relationship or decision, not the mood).
2. Time to answer on the task walks (steps, scrolls, where the answer was found).
3. Audit path still available (tables, assumptions, caveats, sources) without dominating.
4. Language: can a non-specialist explain the answer from headings and captions, qualifiers kept?
5. Composition: one dominant object, each section advances the argument, comparisons on one basis and scale.
6. Evidence and restraint: geometry proves the claim, nothing decorative, all facts survived.
7. Mobile and trust: no overflow at 375, 44 px targets, contrast, labels, sources.

No single beauty number is the gate. A page that fails "find the answer in one viewport" is not a pass.

Key pages: `home-empty` (`/`), `home-filled` (`/?a=101&b=147`, 2 adults 520.000 + 410.000, adult 1 in folkekirken,
vuggestue + børnehave, grundværdi 1.500.000), `home-missing` (`/?a=563&b=510`, same adults, one vuggestue),
`kommune-kbh`, `kommune-fanoe`, `metode`, `404`. Shots: `.orchestra/shots/v2-r1/<before|variant-a|variant-b|after>/`
(script `.orchestra/shots.mjs`, not committed).
