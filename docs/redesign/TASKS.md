# Reader tasks

Round ks-polish-20261130c changes only ks-story-home. Time boxes are review targets, not measured browser timings.

| Reader | Job | Acceptance / target |
|---|---|---|
| Household considering a move | Find the shortest path to a yearly comparison | First phone screen identifies the question and kommune inputs; unchanged by this round |
| Reader finishing the calculator | Understand how municipal tax varies nationally | After results, read the published minimum and maximum, year and coverage within 10 seconds |
| Reader checking the national view | Distinguish the country figure from individual kommuner | Shared rate axis; explicitly labelled DST Hele landet, never an invented average |
| Reader at either end of the range | Open the relevant kommune fact sheet | Every tied endpoint has a named link; within 20 seconds |
| Reader deciding where to live | Understand why the lowest rate is not the lowest household cost | One plain paragraph names care, church tax and land tax; no overall cheapest claim |
| Reader auditing an answer | Find method, limits and official source | Short method close and link to full method, source beside national figure; within 20 seconds |
| Privacy-conscious reader | Learn what is shared and who runs the tool | Home closes name local inputs, kommune-code-only URLs, no cookies/account/tracking, independent project |

## Review evidence

Before: live HTML has calculator headings only, then the all-kommuner disclosure and global footer.
After: static acceptance tests verify the national story and closes without JavaScript.
Browser timings, screenshots and pointer/keyboard evidence remain blocked by sandbox Chromium launch permissions; do not score them as passed.

## ks-funnel-20261205a: static signature charts

The existing tasks above remain. This round covers ks-signature-static for the default pair.

| Reader | Task | Acceptance evidence |
|---|---|---|
| Reader without JavaScript | See the default pair's published care differences | Final bar widths in exported HTML |
| Reader comparing care types | Compare lengths on one shared scale | Numeric scale beside every bar, fitted to shown differences |
| Reader checking the period | Find the table and year beside the graphic | RES88 or PSKAT and manifest period in each caption |
| Screen reader user | Read the meaning without interpreting colour | Figure caption names cheaper kommune and yearly difference |
| Reader opening a kommune | See final rank strip and national context | Exported strips on all 98 pages; sources and existing legend retained |
| Reader with reduced motion | Read final values immediately | No animation, delayed reveal or new motion |

Browser task scores and before/after screenshots are unverified: sandbox blocks Chromium launch.
Do not treat static checks as a pointer, layout or Lighthouse pass.
