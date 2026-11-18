// Renders public/og.png (1200 × 630) with the approved logo mark (docs/brand/A-mark.svg) and the self-hosted Public Sans.
// Run by hand when the card changes: `node scripts/og.mjs`. Needs the Playwright Chromium from `npx playwright install`.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const font = readFileSync(path.join(root, "src/app/fonts/PublicSans-latin-var.woff2")).toString("base64");
// Same paths as the pack; viewBox cropped to the drawing, as in the header (src/components/Site.tsx).
const mark = readFileSync(path.join(root, "docs/brand/A-mark.svg"), "utf8")
  .replace(/viewBox="[^"]*"/, 'viewBox="698 858 653 331"')
  .replace(/ width="\d+" height="\d+"/, ' width="64" height="32"');

const html = `<!doctype html><html lang="da"><head><meta charset="utf-8"><style>
@font-face { font-family: "Public Sans"; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 100 900; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: #f2f5f4; color: #13201d; font-family: "Public Sans", sans-serif;
  padding: 72px 80px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 16px; font-size: 36px; font-weight: 600; letter-spacing: -0.01em; }
.brand svg { display: block; }
h1 { margin-top: 92px; font-size: 64px; line-height: 1.12; font-weight: 600; letter-spacing: -0.02em; max-width: 960px; }
p { margin-top: 40px; font-size: 24px; color: #4c5c58; }
.bar { margin-top: auto; display: flex; height: 16px; }
.bar span { flex: 1; } .bar .a { background: #0a6b5c; border-radius: 8px 0 0 8px; } .bar .b { background: #80366f; border-radius: 0 8px 8px 0; }
</style></head><body>
<div class="brand">${mark}<span>Kommunespænd</span></div>
<h1>Hvad koster det at bo i den ene kommune frem for den anden?</h1>
<p>Kommuneskat, kirkeskat, pasning og grundskyld. Tal fra Danmarks Statistik.</p>
<div class="bar"><span class="a"></span><span class="b"></span></div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(root, "public/og.png"), type: "png" });
await browser.close();
console.log("wrote public/og.png");
