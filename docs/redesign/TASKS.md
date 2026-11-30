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
