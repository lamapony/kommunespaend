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
**Intro**: H1 "Hvad koster det at bo i den ene kommune frem for den anden?", lead paragraph (round 2: one sentence on
phones, "Tal fra Danmarks Statistik." from 640 px). JSON-LD `WebApplication` with
`isBasedOn` the four datasets.

**Form "Kommuner og husstand"** (left column ≥ lg, sticky behaviour not used; top on phones)
| Control | States |
|---|---|
| Kommune A combobox (teal swatch + border) | type-ahead with diacritic folding (o→ø, aa→å), arrow keys, Enter, Escape, Tab picks; empty result "Ingen kommune hedder sådan"; default København (101) |
| "Byt om" button | swaps A and B, updates `?a=&b=`; round 2: at the end of the "To kommuner" heading row, aria-label "Byt om på kommune A og B" |
| Kommune B combobox (plum) | as A; default Frederiksberg (147) |
| URL state | only `?a=<code>&b=<code>`; read after hydration; invalid codes ignored |
| Privacy sentence | "Det, du skriver, bliver i din browser..." |
| Voksne segmented control (1 voksen / 2 voksne) | radio inputs |
| Per adult: income field (kroner) | label switches "løn før skat om året" / "skattepligtig indkomst om året"; Danish amount parser; regroups on blur; invalid → amber message under field, `aria-invalid`, named in the total; shown while typing once the text can no longer become an amount |
| Per adult: "Voksen N er medlem af folkekirken" checkbox | |
| "Avanceret" checkbox | switches to taxable income (skips am-bidrag/fradrag) |
| Børn i pasning: list of up to 4 children, each a select (dagpleje, vuggestue, børnehave, SFO with ages) + "Fjern" | empty: "Ingen børn tilføjet."; "Tilføj barn" hidden at 4 |
| Grundværdi (valgfri) field + hint | same kroner rules |

**Result column**
| Block | Content | States |
|---|---|---|
| Total "Forskel om året" (`#total`) | sentence "<cheaper> er <C kr.> billigere om året" (round 2: + " i <what is in the sum>" when incomplete); round 2: breakdown table "Hvor forskellen kommer fra" (C, one line per row, amounts under "Billigere i <A>" / "Billigere i <B>", "I alt billigere", "Forskel"; left-out rows "<type>: ikke med i summen" in amber); "I alt i <kommune>" per kommune (C); "<Skat, pasning og grundskyld> i alt for jeres husstand. Vejledende." | empty: prompt to type + button "Skriv jeres løn" (round 2, focuses the first income field); equal: "Samme beløb i begge kommuner"; invalid-field note (amber); excluded note (amber): lines missing, lunch-only per child, unlike children grouped |
| Phone total bar | fixed bottom, appears when `#total` is out of view and there is an answer; "Ikke alt er med" (amber rule) when incomplete; link "Se summen"; round 2: before any answer, below `lg`, a prompt with button "Skriv løn" | |
| Skat | before income: rate rows Kommuneskat, Kirkeskat (F); after: per line kroner (C) with "sats" (F), diff bar + sentence; kirkeskat line names which adults; note when no church member; simplification note + link `/metode#skat`; **S** PSKAT | missing rate → "Ikke offentliggjort" amber, line out of sum |
| Pasning om året | note (full takst before tilskud, 1 Jan); empty state: preview of 4 care types as one-child households (C main = takst + frokost, F cells under) + prompt "Tilføj et barn..."; with children: one row per child "Barn N: <type>" | care type missing "Findes ikke i kommunen" (amber) + "ikke med i summen"/"kan ikke sammenlignes"; both missing names both; lunch missing → "(kun takst)" on bar + amber note; lunch included vs unpublished → "unlike": muted figures, no bar, reason, grouped "af samme grund som ovenfor"; legend sentences for "Frokost indgår i taksten" and "Findes ikke i kommunen"; private institutions note; **S** RES88 |
| Grundskyld | without land value: promille row (F); with: "For en ny køber, vejledende" kroner (C) + promille (F) + bar; cap/rabat limitation + link `/metode#grundskyld`; **S** PSKAT "Samme promille som EJDSK2." | |
| Normering: børn pr. voksen | 3 rows (dagpleje, 0-2, 3-5) (F); "lower = more adults"; "Indgår ikke i summen" | 0,0 where care type missing → "–" + "Findes ikke i kommunen" + "DST: 0,0"; missing → "Ikke offentliggjort"; **S** BOERN8 "Opgjort i den kommune, hvor institutionen ligger." |
| Billigere pasning fra 2027? | L 35 status (K, checked date), 2nd/3rd reading dates (K), ministry savings table (K, 4 rows), basis note, "we do not compute 2027 prices"; **S** Folketingets åbne data + ministry, with fetched dates | |
| Signed difference bar | one scale per screen (`barScale`), centre axis, teal left / plum right, cheaper named in words | "Samme beløb" |
| "Alle 98 kommuner" disclosure | `<details>`, links to all 98 kommune pages | closed by default (works without JS) |

**No-JS**: renders København vs Frederiksberg rates, care preview, normering and 2027 box from the server HTML; inputs
and swap do nothing; `?a=&b=` is not applied.

## `/kommune/[slug]` (98 static pages)
| Element | Notes |
|---|---|
| Breadcrumb "Sammenlign kommuner / <name>" | |
| H1 "<name> Kommune: skat, pasning og normering", lead | |
| CTA "Sammenlign <name>" | `/?a=<code>&b=101` (or 147 for København) |
| Skat <year> | Kommuneskat, Kirkeskat, Grundskyldspromille (F), rank "N. laveste/højeste af 98 (delt plads)", shared lavest-højest strip, diff vs Hele landet, "Hele landet" (F); note; **S** PSKAT |
| Normering <year> | 3 ratio rows (F), diff vs Hele landet, Hele landet (F); 0,0 + no care → "–" + "Findes ikke i kommunen. DST: 0,0"; **S** BOERN8 |
| Pasning: forældrebetaling om året, <year> | Dagpleje, Vuggestue (+ frokost), Børnehave (+ frokost), SFO (F) with rank among kommuner that have the type, strip, diff vs Hele landet, lunch "indgår i taksten" / "+ frokost X" / "Ikke offentliggjort"; missing type "Findes ikke i kommunen"; note; **S** RES88 |
| Metadata | unique title/description with periods, canonical, OG |

## `/metode`
Sections (anchors): intro + disclaimer; `#skat` steps with constants (K); `#pasning` + RES88 footnote; `#grundskyld`
(80 % base, cap not modelled, links to Den juridiske vejledning); `#normering`; `#placering` (round 3); `#2027` ("2027-priser"); `#satser` table of constants
with source and verified date; `#kilder` manifest per table (title, period, updated, fetched, link) + licence;
`#begraensninger`; `#privatliv`.

## 404
H1 "Siden findes ikke", one sentence on the address pattern, "Find en kommune" combobox (round 3), primary button
"Sammenlign to kommuner", link to the list of all 98. Danish, static `404.html`.

## Round check
| Round | Date | Routes | Controls | Figures / source lines | Result |
|---|---|---|---|---|---|
| 1 (start) | 2026-11-20 | 4 types, 101 pages + 404 | as above | audit: 30 pairs, 693 figures, 25 missing, 0 mismatches | baseline |
| 1 (end) | 2026-11-20 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; per-card legends replaced by one sticky names header (same names, same colours); "Se summen" kept on the phone bar | audit unchanged: 30 pairs, 693 figures, 25 missing, 0 mismatches; source lines: 5 on `/`, 3 per kommune page (each now with the DST update date); kommune care rows add a takst + frokost headline, every published cell still shown | nothing dropped |
| 2 (end) | 2026-11-20 | same 101 pages + 404 | all controls and states present; "Byt om" moved to the heading row; phone bar note shortened to "Ikke alt er med" (same signal, amber rule), plus the scope in the sentence | audit unchanged: 30 pairs, 693 figures, 25 missing, 0 mismatches; 5 source lines on `/`; care cells where lunch adds nothing show the published takst as the main figure (it was printed twice); every published cell still shown; line amounts now whole kroner before differences (at most 1 kr. per line) | nothing dropped; added breakdown table, scoped headline, empty-state verb buttons |

| 3 (end) | 2026-11-21 | same 101 pages + 404, sitemap 100 URLs | all controls and states present; 404 adds a "Find en kommune" combobox (goes to the kommune page; without JS the list link does the same) and drops its body link to metode (header and footer still link there); header link marks the current page | audit unchanged: 30 pairs, 693 figures, 25 missing cells, 0 mismatches; source lines unchanged (5 on `/`, 3 per kommune page); kommune normering rows gain rank + strip; the pasning note's ranking details moved to metode `#placering` (nothing dropped); metode "Kontrolleret"/"Hentet" dates shown once in a caption while all rows share one date (a column again if they differ); BOERN8 footnote folded in `<details>` (still in the HTML); the left-out child's missing lunch cell moved from a column note into its row sentence (same audited `data-figure`) | nothing dropped; added 404 finder, metode `#placering`, normering ranks |

Round 3 additions (now part of the inventory): metode section `#placering` (how kommune pages rank, ties, lunch,
0,0); 404 "Find en kommune" combobox; kommune page normering rank strip and "Sådan placerer vi" links on Pasning and
Normering; block titles with years on `/` ("Skat 2026", "Pasning 2026" / "Forældrebetaling om året", "Grundskyld 2026",
"Normering 2025" / "Børn pr. voksen"); forced-colours rendering of all data marks.

Round 1 additions (now part of the inventory): `<noscript>` note on `/`; `#alle-kommuner` anchor on the list of 98;
kommune page BreadcrumbList JSON-LD, takst + frokost headline with rank on that figure ("efter takst alene" when the
kommune's lunch rate is missing), strip key per card with a national tick; metode "På denne side" contents and a
"Kontrolleret" column; 404 links to the list and the method page; sitemap `lastModified`.
