# Kommunespænd

Static, Danish, phone-first tool: pick two of Denmark's 98 kommuner and see the yearly kroner difference in the
costs that depend on the kommune (kommuneskat, kirkeskat, daycare parent payment, grundskyld), next to the
child-to-staff ratios. All figures come from Danmarks Statistik (Statistikbanken, CC BY 4.0) with table and year
under every block. Nothing the user types leaves the browser.

Static export (`out/`), Cloudflare Pages compatible: no server code, no API routes, no cookies, no analytics.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Static export to `out/` (runs `data:build` first) |
| `npm start` | Serve `out/` on port 3000 with the `public/_headers` rules |
| `npm run lint` / `npm run typecheck` | ESLint 9 / `tsc --noEmit` |
| `npm test` | vitest unit tests (model, parser, client data build) |
| `npm run e2e` | Playwright against `out/` (build first): comparator, figure audit, axe, privacy, static pages |
| `npm run data` | Re-fetch PSKAT, RES88, BOERN8, EJDSK2 from `api.statbank.dk` into `data/statbank/` and `data/manifest.json` |
| `npm run data:check` | Sanity asserts on the committed JSON |
| `npm run data:build` | Compact `public/data/kommuner.json` for the site (also `prebuild` and `pretest`) |

## Data refresh
The fetch loads and parses all four tables before writing any extract or the manifest. If a request or parse fails,
the previous files stay unchanged. Final filesystem writes are not transactional; a disk/write failure still requires
restoring the snapshot or running the fetch again before building.

`.github/workflows/data-refresh.yml` runs weekly (and on demand). It re-fetches, and `scripts/refresh-plan.mjs`
compares the result with the committed `data/` (content only; the fetch's own `fetchedAt`/`generatedAt` do not
count). If something changed it runs every check on the new data and opens a PR. The dry run (`simulate`) back-dates
RES88 in the old manifest copy to prove the comparison detects an update; when the fetch matches the committed data
it reports that in the run summary and opens no PR. Nothing is deployed. Locally: `npm run data && npm run data:check && git diff data/`.

## Configuration
`NEXT_PUBLIC_SITE_URL` sets the canonical origin (default `https://kommunespaend.pages.dev`). Until it is set to a
real domain the site is `noindex` and `robots.txt` disallows crawling.

## Docs
- `PRODUCT.md`, `DESIGN.md`, `CLAUDE.md` (taste): product brief and design decisions
- `docs/MODEL.md`: the household model, constants with sources, worked examples, limits
- `docs/STATUS.md`: what was verified live and when, divergences from the research notes, next steps
