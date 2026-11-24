import { expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { KOMMUNER, RAW, pct } from "./helpers";

const out = path.resolve(__dirname, "../../out");

test("out/ has the static pages and no server code", () => {
  for (const f of ["index.html", "metode.html", "404.html", "sitemap.xml", "robots.txt", "og.png", "icon.svg", "favicon-32.png", "favicon-64.png", "apple-touch-icon.png", "favicon.ico", "_headers"]) expect(existsSync(path.join(out, f)), f).toBe(true);
  const kommuner = readdirSync(path.join(out, "kommune")).filter((f) => f.endsWith(".html"));
  expect(kommuner).toHaveLength(98);
  expect(existsSync(path.join(out, "api"))).toBe(false);
  expect(existsSync(path.join(out, "_worker.js"))).toBe(false);
  const sitemap = readFileSync(path.join(out, "sitemap.xml"), "utf8");
  expect(sitemap.match(/<loc>/g)).toHaveLength(100);
  expect(readFileSync(path.join(out, "robots.txt"), "utf8")).toContain("Disallow: /");
});

test("home: Danish, canonical, Open Graph, noindex on the default domain, JSON-LD WebApplication", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "da");
  await expect(page).toHaveTitle(/Kommuneskat, daginstitution pris og grundskyld/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://kommunespaend.pages.dev");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.png$/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(ld["@type"]).toBe("WebApplication");
  await expect(page.getByText("Uafhængigt værktøj, ikke en myndighed. Ikke rådgivning.")).toBeVisible();
});

test("icons: SVG favicon, 32/64 PNG, apple-touch-icon, all served", async ({ page, request }) => {
  await page.goto("/");
  const icons = page.locator('link[rel="icon"]');
  await expect(icons).toHaveCount(3);
  await expect(icons.nth(0)).toHaveAttribute("href", "/icon.svg");
  await expect(page.locator('link[rel="icon"][sizes="32x32"]')).toHaveAttribute("href", "/favicon-32.png");
  await expect(page.locator('link[rel="icon"][sizes="64x64"]')).toHaveAttribute("href", "/favicon-64.png");
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/apple-touch-icon.png");
  for (const href of ["/icon.svg", "/favicon.ico", "/favicon-32.png", "/favicon-64.png", "/apple-touch-icon.png"]) expect((await request.get(href)).status(), href).toBe(200);
  // Header mark is the approved drawing (two paths in the ka and kb tokens), decorative next to the live name.
  const mark = page.getByRole("banner").locator("svg[aria-hidden=true]");
  await expect(mark.locator("path")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Kommunespænd, forside" })).toContainText("Kommunespænd");
});

test("titles and descriptions are unique per page type", async ({ page }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const p of ["/", "/metode", "/kommune/koebenhavn", "/kommune/aarhus"]) {
    await page.goto(p);
    const t = await page.title();
    const d = (await page.locator('meta[name="description"]').getAttribute("content"))!;
    expect(titles.has(t), `duplicate title: ${t}`).toBe(false);
    titles.add(t);
    expect(descriptions.has(d), `duplicate description: ${d}`).toBe(false);
    descriptions.add(d);
    expect(d.length).toBeGreaterThan(80);
  }
});

test("kommune page: ranks, figures vs Hele landet, comparator link pre-filled", async ({ page }) => {
  await page.goto("/kommune/koebenhavn");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("København Kommune: skat, pasning og normering");
  // Expectations come from the extract, so a refreshed or corrected rate does not need a test edit.
  const kom = RAW.PSKAT.data["101"].KOM!;
  const rank = KOMMUNER.filter((k) => RAW.PSKAT.data[k.code].KOM! < kom).length + 1;
  await expect(page.locator('[data-figure="PSKAT:101:KOM"]')).toHaveText(pct(kom));
  await expect(page.locator(`[data-rank="${rank}/98"]`).first()).toBeVisible();
  for (const t of ["PSKAT", "RES88", "BOERN8"]) await expect(page.getByTestId("source").filter({ hasText: t })).toHaveCount(1);
  await page.getByRole("link", { name: "Sammenlign København", exact: true }).click();
  await expect(page).toHaveURL(/\/\?a=101&b=147$/);
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue("København");
});

test("kommune page: each normering row says in words whether there are more or fewer children per adult than the country", async ({ page }) => {
  const one = (n: number) => new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(n));
  // Kommuner with both directions and an equal row, picked from the extract so a refresh does not need a test edit.
  const nat = RAW.BOERN8.data["000"];
  const series = ["1", "2", "3"] as const;
  // The page shows "Findes ikke i kommunen" instead of a comparison for a published 0,0 where RES88 has no such care.
  const careOf = { "1": "F47", "2": "F03", "3": "F50" } as const;
  const hasCare = (code: string, s: (typeof series)[number]) => !(RAW.BOERN8.data[code][s] === 0 && RAW.RES88.data[code][careOf[s]] === null);
  const picks = new Set<string>();
  for (const want of [(d: number) => d < 0, (d: number) => d > 0, (d: number) => d === 0]) {
    const k = KOMMUNER.find((a) => series.some((s) => RAW.BOERN8.data[a.code][s] !== null && nat[s] !== null && hasCare(a.code, s) && want(Math.round((RAW.BOERN8.data[a.code][s]! - nat[s]!) * 10))));
    if (k) picks.add(k.code);
  }
  expect(picks.size).toBeGreaterThan(0);
  const client = JSON.parse(readFileSync(path.resolve(__dirname, "../../public/data/kommuner.json"), "utf8")) as { kommuner: { code: string; slug: string }[] };
  for (const code of picks) {
    await page.goto(`/kommune/${client.kommuner.find((a) => a.code === code)!.slug}`);
    const block = page.getByTestId("block-normering");
    await expect(block).not.toContainText("over hele landet");
    await expect(block).not.toContainText("under hele landet");
    for (const s of series) {
      const v = RAW.BOERN8.data[code][s];
      const n = nat[s];
      if (v === null || n === null || !hasCare(code, s)) continue;
      const d = Math.round((v - n) * 10) / 10;
      await expect(block).toContainText(d === 0 ? "som hele landet" : `${one(d)} ${d < 0 ? "færre" : "flere"} børn pr. voksen end hele landet`);
    }
  }
});

test("method page prints the manifest, licence and constants", async ({ page }) => {
  await page.goto("/metode");
  const m = page.getByTestId("manifest");
  for (const t of ["PSKAT", "RES88", "BOERN8", "EJDSK2"]) await expect(m).toContainText(t);
  await expect(page.getByText("CC BY 4.0").first()).toBeVisible();
  await expect(page.getByText("54.100 kr.").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kendte begrænsninger" })).toBeVisible();
});

test("unknown path shows the Danish 404", async ({ page }) => {
  const res = await page.goto("/findes-ikke");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Siden findes ikke" })).toBeVisible();
});
