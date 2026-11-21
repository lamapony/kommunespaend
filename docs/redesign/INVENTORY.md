# Kommunespænd: inventory

Everything a person can see or do, per route. A redesign round may move, restyle or reword these, never drop one.
Re-checked at the end of each round (see the "Round check" table at the bottom). Started in round 1 (2026-11-20)
from `main` at `2c89184`, by reading every page in the browser at 375, 768 and 1440 px and the source.

Legend: **F** figure from data/statbank (audited by `tests/e2e/audit.spec.ts` via `data-figure`), **C** computed by
`src/lib/model.ts` from F + constants, **K** constant from `src/lib/constants.ts`, **S** source line.

## Global (every page)
| Element | Notes |
|---|---|
| Skip link "Spring til indhold" | sr-only until focused, jumps to `#main` |
| Sample-data banner | only when `public/data/kommuner.json` is sample data (`DATA.sample`), amber, `role=alert` |
| Header: logo mark (two squares, teal/plum) + live text "Kommunespænd" | links to `/`, `aria-label="Kommunespænd, forside"` |
| Header nav: "Metode og kilder" | `/metode` |
| Footer: disclaimer "Uafhængigt værktøj, ikke en myndighed. Ikke rådgivning." | |
| Footer: data line: Danmarks Statistik (Statistikbanken), licence, "Data hentet <date>", privacy sentence | date = PSKAT `fetchedAt` |
| Footer link "Metode, kilder og begrænsninger" | |
| Metadata | Danish title + description per page, canonical, Open Graph (`/og.png` 1200×630), Twitter large card, icons (SVG, 32/64 PNG, ICO, apple-touch 180), theme colour, `lang="da"` |
| Robots / sitemap | `robots.txt` disallows all and pages are `noindex` until `NEXT_PUBLIC_SITE_URL` is a real domain; `sitemap.xml` lists `/`, `/metode`, 98 kommune pages |
| Security headers | `public/_headers` CSP self-only, nosniff, DENY, referrer, permissions; `*.pages.dev` noindex |
| No-JS | all pages render server-side HTML; only the comparator's interactivity needs JS (see `/`) |

## `/` comparator
**Intro**: H1 "Hvilken kommune er billigere for jer?" (v2 r1; was "Hvad koster det at bo i den ene kommune frem for den
anden?", which stays in the meta description), lead paragraph (one sentence on phones, "Tal fra Danmarks Statistik."
from 640 px). JSON-LD `WebApplication` with `isBasedOn` the four datasets.

**Order (v2 r1, variant A "Parret øverst")**: DOM and phone order is "To kommuner" → "Forskel om året" → "Jeres
husstand" → "Tallene bag summen" (Skat, Pasning, Grundskyld) → "Uden for summen" (Normering, Pasning 2027) → "Alle 98
kommuner". From lg the household form is the sticky left column (5/12); pair, answer and evidence stack on the right
(7/12).

**"To kommuner" panel** (`data-testid="pair"`, head of the result column)
| Control | States |
|---|---|
| Kommune A combobox (teal swatch + border), side by side with B in the two row columns | type-ahead with diacritic folding (o→ø, aa→å), arrow keys, Enter, Escape, Tab picks; empty result "Ingen kommune hedder sådan"; default København (101); 15 px below 640 px, long names end in an ellipsis; list may be wider than the field (B's anchored right) |
| "Byt om" button | swaps A and B, updates `?a=&b=`; at the end of the "To kommuner" heading row, aria-label "Byt om på kommune A og B" |
| Kommune B combobox (plum) | as A; default Frederiksberg (147) |
| URL state | only `?a=<code>&b=<code>`; read after hydration; invalid codes ignored; v2 r2: zero-padded codes and kommune slugs accepted, one kommune or the same one twice gets a different second kommune, and a query that named anything is rewritten to the pair on screen; picking the other side's kommune swaps the pair |

**Form "Jeres husstand"** (left column ≥ lg, sticky with its bottom clear of the answer bar; after the answer on phones)
| Control | States |
|---|---|
| Privacy sentence | "Det, du skriver, bliver i din browser..." |
| Voksne segmented control (1 voksen / 2 voksne) | radio inputs |
| Per adult: income field (kroner) | label switches "løn før skat om året" / "skattepligtig indkomst om året"; Danish amount parser; regroups on blur; invalid → amber message under field, `aria-invalid`, named in the total; shown while typing once the text can no longer become an amount |
| Per adult: "Voksen N er medlem af folkekirken" checkbox | |
| "Avanceret" checkbox | switches to taxable income (skips am-bidrag/fradrag) |
| Børn i pasning: list of up to 4 children, each a select (dagpleje, vuggestue, børnehave, SFO with ages) + "Fjern" | empty: "Ingen børn tilføjet."; "Tilføj barn" hidden at 4 |
| Grundværdi (valgfri) field + hint | same kroner rules |
| No jump under a tap (v2 r1) | below lg the tapped or typed control keeps its screen position when the answer above it grows or shrinks |

**Result column**
| Block | Content | States |
|---|---|---|
| Total "Forskel om året" (`#total`), directly under the pair | v2 r1: before input "Kommuneskatten er lavere i <A> end i <B>." (or "den samme"; `empty-lead`); source cue "Regnet ud fra Danmarks Statistik, <tables used> (opdateret ...). Sådan regner vi" (`total-source`; "Kilde:" before input); left-out rows carry their reason in the breakdown (a second child out for the same reason: "Af samme grund."), the note under the totals keeps only what the breakdown does not list; sentence "<cheaper> er <C kr.> billigere om året" (round 2: + " i <what is in the sum>" when incomplete); round 2: breakdown table "Hvor forskellen kommer fra" (C, one line per row, amounts under "Billigere i <A>" / "Billigere i <B>", "I alt billigere", "Forskel"; left-out rows "<type>: ikke med i summen" in amber); "I alt i <kommune>" per kommune (C); "<Skat, pasning og grundskyld> i alt for jeres husstand. Vejledende." | empty: prompt to type + button "Skriv jeres løn" (round 2, focuses the first income field); equal: "Samme beløb i begge kommuner"; invalid-field note (amber); excluded note (amber): lines missing, lunch-only per child, unlike children grouped |
| Names bar (v2 r1) | fixed top, over the result column only, shown while the answer or the evidence is under the top edge and the pair panel is out of view (replaces the sticky names header) | |
| Phone total bar | fixed bottom, appears when `#total` is out of view and there is an answer; "Ikke alt er med" (amber rule) when incomplete; link "Se summen"; round 2: before any answer, below `lg`, a prompt with button "Skriv løn" | |
| Skat | before income: rate rows Kommuneskat, Kirkeskat (F); after: per line kroner (C) with "sats" (F), diff bar + sentence; kirkeskat line names which adults; note when no church member; simplification note + link `/metode#skat`; **S** PSKAT | missing rate → "Ikke offentliggjort" amber, line out of sum |
| Pasning om året | note (full takst before tilskud, 1 Jan); empty state: preview of 4 care types as one-child households (C main = takst + frokost, F cells under) + prompt "Tilføj et barn..."; with children: one row per child "Barn N: <type>" | care type missing "Findes ikke i kommunen" (amber) + "ikke med i summen"/"kan ikke sammenlignes"; both missing names both; lunch missing → "(kun takst)" on bar + amber note; lunch included vs unpublished → "unlike": muted figures, no bar, reason, grouped "af samme grund som ovenfor"; legend sentences for "Frokost indgår i taksten" and "Findes ikke i kommunen"; private institutions note; **S** RES88 |
| Grundskyld | without land value: promille row (F); with: "For en ny køber, vejledende" kroner (C) + promille (F) + bar; cap/rabat limitation + link `/metode#grundskyld`; **S** PSKAT "Samme promille som EJDSK2." | |
| Group headings (v2 r1) | "Tallene bag summen" (sub: what the lines show, or before input that the rates become kroner) over Skat, Pasning, Grundskyld; "Uden for summen" ("Indgår ikke i forskellen: ...") over Normering and Pasning 2027, which are outlined on paper instead of white panels | |
| Normering: børn pr. voksen | 3 rows (dagpleje, 0-2, 3-5) (F); "lower = more adults"; "Indgår ikke i summen" | 0,0 where care type missing → "–" + "Findes ikke i kommunen" + "DST: 0,0"; missing → "Ikke offentliggjort"; **S** BOERN8 "Opgjort i den kommune, hvor institutionen ligger." |
| Pasning 2027 (was "Billigere pasning fra 2027?") | sub "Lovforslaget om lavere forældrebetaling og ministeriets skøn."; L 35 status (K, checked date), 2nd/3rd reading dates (K), ministry savings table (K, 4 rows; v2 r2: inside a "Vis" disclosure, still in the HTML), basis note, "we do not compute 2027 prices"; **S** Folketingets åbne data + ministry, with fetched dates | |
| Signed difference bar | one scale per screen (`barScale`), centre axis, teal left / plum right, cheaper named in words | "Samme beløb" |
| "Alle 98 kommuner" disclosure | `<details>`, links to all 98 kommune pages; v2 r2: outlined on paper (not part of the sum) | closed by default (works without JS); opens when the address is `/#alle-kommuner` (404 link) |

**No-JS**: renders the pair panel, the empty answer with the kommuneskat sentence, København vs Frederiksberg rates, care preview, normering and 2027 box from the server HTML; inputs
and swap do nothing; `?a=&b=` is not applied.

## `/kommune/[slug]` (98 static pages)
| Element | Notes |
|---|---|
| Breadcrumb "Sammenlign kommuner / <name>" | |
| H1 "<name> Kommune: skat, pasning og normering", lead | |
| CTA "Sammenlign <name>" | `/?a=<code>&b=101` (or 147 for København) |
| v2 r2: contents "På siden: Skat · Pasning · Normering" | anchor links only, no figures |
| v2 r2: one key line per page | "● <name> | hele landet, hvor der er et landstal." (replaces the three per-card keys) |
| Skat <year> | v2 r2: caption "Skatteprocenter og grundskyldspromille. Et lavere tal betyder lavere skat."; rows from 640 px as figure \| strip (one column of cards); Kommuneskat, Kirkeskat, Grundskyldspromille (F), rank "N. laveste/højeste af 98 (delt plads)", shared lavest-højest strip, diff vs Hele landet, "Hele landet" (F); note; **S** PSKAT |
| Normering <year> | 3 ratio rows (F), diff vs Hele landet, Hele landet (F); 0,0 + no care → "–" + "Findes ikke i kommunen. DST: 0,0"; v2 r2: a ratio for a care type RES88 says does not exist carries "Taksterne for 2026 (RES88) viser ingen <type> i <name>; normeringen er fra 2025."; **S** BOERN8 |
| Pasning: forældrebetaling om året, <year> | Dagpleje, Vuggestue (+ frokost), Børnehave (+ frokost), SFO (F) with rank among kommuner that have the type, strip, diff vs Hele landet, lunch "indgår i taksten" / "+ frokost X" / "Ikke offentliggjort"; missing type "Findes ikke i kommunen"; note; **S** RES88 |
| Metadata | unique title/description with periods, canonical, OG |

## `/metode`
Sections (anchors): intro + disclaimer; v2 r2: "Kort fortalt" (three steps, DST update date per table, link to `#kilder`); `#skat` steps with constants (K); `#pasning` + RES88 footnote; `#grundskyld`
(80 % base, cap not modelled, links to Den juridiske vejledning); `#normering`; `#placering` (round 3); `#2027` ("2027-priser"); `#satser` table of constants
with source (v2 r2: on its own line under the constant's name) and verified date; `#kilder` manifest per table (title, period, updated, fetched, link) + licence;
`#begraensninger`; `#privatliv`.

## 404
Title "Siden findes ikke | Kommunespænd" (v2 r2), noindex; H1 "Siden findes ikke", one sentence on the address pattern, "Find en kommune" combobox (round 3), primary button
"Sammenlign to kommuner", link to the list of all 98. Danish, static `404.html`.

## Round check
| Round | Date | Routes | Controls | Figures / source lines | Result |
|---|---|---|---|---|---|
| 1 (start) | 2026-11-20 | 4 types, 101 pages + 404 | as above | audit: 30 pairs, 693 figures, 25 missing, 0 mismatches | baseline |
| 1 (end) | 2026-11-20 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; per-card legends replaced by one sticky names header (same names, same colours); "Se summen" kept on the phone bar | audit unchanged: 30 pairs, 693 figures, 25 missing, 0 mismatches; source lines: 5 on `/`, 3 per kommune page (each now with the DST update date); kommune care rows add a takst + frokost headline, every published cell still shown | nothing dropped |
| 2 (end) | 2026-11-20 | same 101 pages + 404 | all controls and states present; "Byt om" moved to the heading row; phone bar note shortened to "Ikke alt er med" (same signal, amber rule), plus the scope in the sentence | audit unchanged: 30 pairs, 693 figures, 25 missing, 0 mismatches; 5 source lines on `/`; care cells where lunch adds nothing show the published takst as the main figure (it was printed twice); every published cell still shown; line amounts now whole kroner before differences (at most 1 kr. per line) | nothing dropped; added breakdown table, scoped headline, empty-state verb buttons |
| 3 (end) | 2026-11-21 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; 404 adds a "Find en kommune" combobox (goes to the kommune page; without JS the list link does the same) and drops its body link to metode (header and footer still link there); header link marks the current page | audit unchanged: 30 pairs, 693 figures, 25 missing cells, 0 mismatches; source lines unchanged (5 on `/`, 3 per kommune page); kommune normering rows gain rank + strip; the pasning note's ranking details moved to metode `#placering` (nothing dropped); metode "Kontrolleret"/"Hentet" dates shown once in a caption while all rows share one date (a column again if they differ); BOERN8 footnote folded in `<details>` (still in the HTML); the left-out child's missing lunch cell moved from a column note into its row sentence (same audited `data-figure`) | nothing dropped; added 404 finder, metode `#placering`, normering ranks |
| v2 r1 (end) | 2026-11-21 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; pair moved out of the form into the "To kommuner" panel heading the result column (same two comboboxes and "Byt om"); sticky names header replaced by a fixed names bar (same names, same colours); 2027 block renamed "Pasning 2027" (same content); Normering's "Indgår ikke i summen" moved into the group heading "Uden for summen" | audit unchanged: 30 pairs, 693 figures, 25 missing cells, 0 mismatches; source lines unchanged on blocks (5 on `/`, 3 per kommune page) plus the answer's source cue; left-out reasons moved from the note under the totals into the breakdown rows (same words; the row sentences with the audited missing cells unchanged) | nothing dropped; added empty-answer sentence, answer source cue, group headings, tap anchoring |
| v2 r2 (end) | 2026-11-21 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; kommune pages: three per-card keys → one key line (same marks, same words plus "hvor der er et landstal"), cards in one column instead of a 2-up grid, contents line added; metode: "Kort fortalt" added, satser "Kilde" column folded under each name (same links); comparator: "Byt om" and "Fjern" in the secondary style, picking the other side's kommune swaps instead of showing one kommune twice, breakdown row names link to their rows, normering rows gain a direction sentence, the 2027 ministry table sits behind "Vis" (same rows); 404 gets its own title | audit unchanged: 30 pairs, 693 figures, 25 missing cells, 0 mismatches; source lines unchanged (5 on `/` plus the answer cue, 3 per kommune page); kommune rank wording unified (same places, "(delt plads)" dropped where a span is named; straddling ties now "N.–M. laveste") | nothing dropped; added year note, contents line, Kort fortalt, breakdown links, normering sentences |

Round 3 additions (now part of the inventory): metode section `#placering` (how kommune pages rank, ties, lunch,
0,0); 404 "Find en kommune" combobox; kommune page normering rank strip and "Sådan placerer vi" links on Pasning and
Normering; block titles with years on `/` ("Skat 2026", "Pasning 2026" / "Forældrebetaling om året", "Grundskyld 2026",
"Normering 2025" / "Børn pr. voksen"); forced-colours rendering of all data marks.

Round 1 additions (now part of the inventory): `<noscript>` note on `/`; `#alle-kommuner` anchor on the list of 98;
kommune page BreadcrumbList JSON-LD, takst + frokost headline with rank on that figure ("efter takst alene" when the
kommune's lunch rate is missing), strip key per card with a national tick; metode "På denne side" contents and a
"Kontrolleret" column; 404 links to the list and the method page; sitemap `lastModified`.
