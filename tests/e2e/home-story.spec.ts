import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { KOMMUNER, RAW, pct, slugOf } from "./helpers";

// Read the actual export, so this acceptance gate cannot pass on client-only content.
test("home story: published national range, every kommune mark and closes are in static HTML", () => {
  const html = readFileSync(path.resolve(__dirname, "../../out/index.html"), "utf8");
  const story = html.split('<section id="kommuneskat-i-danmark"')[1].split("</section>")[0];
  const published = KOMMUNER.filter((k) => RAW.PSKAT.data[k.code].KOM !== null);
  const values = published.map((k) => RAW.PSKAT.data[k.code].KOM!);
  const min = Math.min(...values);
  const max = Math.max(...values);
  expect(story).toContain(`Kommuneskat: ${pct(min)} til ${pct(max)}`);
  expect(story.match(/data-national-rate=/g)).toHaveLength(published.length);
  for (const k of published) expect(story).toContain(`data-national-rate="${k.code}"`);
  for (const k of published.filter((k) => [min, max].includes(RAW.PSKAT.data[k.code].KOM!))) {
    expect(story).toContain(`href="/kommune/${slugOf(k.code)}"`);
    expect(story).toContain(k.name);
  }
  expect(story).toContain(pct(RAW.PSKAT.data["000"].KOM!));
  expect(story).toContain('role="img"');
  expect(story).toContain(`aria-label="Kommuneskat ${RAW.PSKAT.period}: ${published.length} kommuner`);
  expect(story).toContain("ikke et simpelt gennemsnit");
  expect(story).toContain("PSKAT");
  expect(story).toContain(RAW.PSKAT.period);
  expect(html.indexOf('id="total"')).toBeLessThan(html.indexOf('id="kommuneskat-i-danmark"'));
  for (const id of ["home-method", "home-privacy", "home-about"]) expect(html).toContain(`id="${id}"`);
  expect(html).toContain("Ingen konto, cookies eller statistik-scripts.");
  expect(html).toContain('id="alle-kommuner"');
});

test("national story links open the kommune and full method with JavaScript disabled", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  const story = page.locator("#kommuneskat-i-danmark");
  await expect(story.getByRole("img")).toBeVisible();
  const target = await story.getByRole("link").first().getAttribute("href");
  await story.getByRole("link").first().click();
  expect(new URL(page.url()).pathname).toBe(target);
  await page.goto("/");
  await page.getByRole("link", { name: "Se metode, tabeller og begrænsninger" }).click();
  await expect(page).toHaveURL(/\/metode$/);
  await context.close();
});
