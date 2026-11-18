# Kommunespænd

Static Danish open-data tool. See README.md (commands), PRODUCT.md (brief), DESIGN.md (tokens), docs/MODEL.md
(model), docs/STATUS.md (verification log). Data honesty rules: every figure from data/statbank via
`npm run data`, a source line on every block, missing stays missing, constants only in src/lib/constants.ts.

## taste
- Own identity inside the studio family: teal for kommune A, plum for kommune B. The pair of colours *is* the
  brand; the wordmark is two adjoining squares in those colours before "Kommunespænd". No Lønspænd cobalt.
- Cool mineral paper (#F2F5F4), not warm cream; ink is green-black, not pure black.
- Public Sans (civic, open, tabular figures). One family, two weights (400, 600).
- One memorable element: the signed difference bar per line. No hero illustration, no gradients, no stat-card kit.
- Copy: plain Danish, sentence case, verbs on buttons. Say "billigere/dyrere om året" rather than "+/-".
- Sign convention on screen: always name the cheaper kommune in words; never rely on a minus sign or colour alone.
- Missing data looks different (amber note), never like a zero.
- Source line is small and muted but always visible, never behind a tooltip.
- Light theme only in v1 (fewer contrast pairs to verify); dark mode is listed under Next.
