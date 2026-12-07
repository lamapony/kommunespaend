# Home national story

Read the root DESIGN.md for the established product tokens, type, spacing, radius and comparison rules.
This focused addition keeps Public Sans, mineral paper, ink and existing A/B colours. No identity refresh.

## Live references inspected 2026-11-30

- https://lonspaend.dk: tool first, then national story, method, privacy and about in one scroll. HTML headings inspected directly.
- https://www.dst.dk/da/Statistik/emner/oekonomi/offentlig-oekonomi/skatter-og-afgifter: separate rate scope, unit and years; source access accompanies evidence. No borrowing of its numbers.
- https://service-manual.ons.gov.uk/: public statistics need a direct reading path and a full audit path. Existing ONS-derived typography rules remain in REFERENCE.md.

## Composition

One national tax-rate strip uses the same lowest-to-highest language as kommune pages. A single finding,
then the distribution and precise endpoint links, then one limitation paragraph. Closes are short prose,
not repeated cards. Keep the calculator first; do not put a national summary above its result.

## Data and evidence

Only PSKAT KOM published cells determine the distribution and endpoints. Preserve all ties. Missing cells
say `no data` and are excluded, never zero-filled. Source period and update date travel with the strip.
Hele landet is the published DST figure, not an unweighted mean of kommune rates. All marks use one
linear axis from published kommune minimum to maximum. Equal values share a position; when all values
are equal, centre them. Draw no country marker outside that domain. No inferred household savings.

## Reject generated-design reflexes

No metric-card grid, new palette, ornamental icons, pills, gradients, shadows or entrance reveals.
A/B colours keep their comparison meaning; the national strip uses neutral ink. No dead controls.
Endpoints are ordinary 44px links, SVG is static and described in text. No hover movement or motion.

## Verification order

Baseline UI: existing tokens, readable hierarchy and no removed controls. Accessibility: heading order,
figure caption, source, named links, focus inherited from globals, no colour-only claim. Motion/performance:
server component, no event handlers or animation, final SVG in HTML. Browser checks at 375/768/1440,
320px overflow and enlarged text plus Lighthouse remain required where Chromium can launch.

## Entity opening (ks-entity-pages)

Keep the established typography and strip graphics. The heading states the kommuneskat relationship;
its lead gives the two published rates, period and difference in percentage points. Put PSKAT source
access and the boundary of the claim directly below. Do not equate tax rate with household cost.
Missing kommune or national values say `no data`; no inferred average or substitute metric.
Place JSON-LD uses the same finding and identifies the kommune by code, URL and country, alongside
existing breadcrumbs. Keep existing unique metadata and pre-filled comparison links.
This adds no animation, containers, palette changes or client code. Review baseline UI, then semantics
and focus, then motion/performance. The existing three job references above still apply.
