import { expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { KOMMUNER, RAW, kr, pct, slugOf } from "./helpers";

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

test("kommune page: vuggestue and børnehave headline takst + frokost and rank on that figure; lunch missing ranks on takst", async ({ page }) => {
  // Pairs (takst, lunch) from the extract, so a refresh does not need a test edit.
  for (const [takstCode, lunchCode] of [["F03", "F58"], ["F50", "F59"]] as const) {
    const pays = (c: string) => {
      const t = RAW.RES88.data[c][takstCode];
      const l = RAW.RES88.data[c][lunchCode];
      return t === null || l === null ? null : t + l;
    };
    const withLunch = KOMMUNER.find((k) => (RAW.RES88.data[k.code][lunchCode] ?? 0) > 0)!;
    const sum = pays(withLunch.code)!;
    const all = KOMMUNER.map((k) => pays(k.code)).filter((v): v is number => v !== null);
    const rank = all.filter((v) => v < sum).length + 1;
    await page.goto(`/kommune/${slugOf(withLunch.code)}`);
    await expect(page.locator(`[data-computed="${takstCode}+${lunchCode}"]`)).toHaveText(kr(sum));
    await expect(page.locator(`[data-rank="${rank}/${all.length}"]`)).toHaveCount(1);

    const noLunch = KOMMUNER.find((k) => RAW.RES88.data[k.code][lunchCode] === null && RAW.RES88.data[k.code][takstCode] !== null);
    if (noLunch) {
      await page.goto(`/kommune/${slugOf(noLunch.code)}`);
      const row = page.locator(`[data-figure="RES88:${noLunch.code}:${lunchCode}"]`);
      await expect(row).toHaveAttribute("data-missing", "");
      await expect(page.getByText("efter takst alene").first()).toBeVisible();
    }
  }
});

test("kommune page: each block links to its method section, and the placement is explained there", async ({ page }) => {
  await page.goto("/kommune/koebenhavn");
  const blocks: [string, string][] = [
    ["block-skat", "placering"],
    ["block-pasning", "pasning"],
    ["block-normering", "normering"],
  ];
  for (const [testid, section] of blocks) {
    const links = page.getByTestId(testid).locator('a[href^="/metode#"]');
    await expect(links, testid).toHaveCount(1);
    await expect(links).toHaveAttribute("href", `/metode#${section}`);
  }
  await page.getByTestId("block-skat").getByRole("link", { name: "Sådan finder vi placeringen" }).click();
  await expect(page).toHaveURL(/\/metode#placering$/);
  for (const [, section] of blocks) await expect(page.locator(`[id="${section}"]`)).toHaveCount(1);
  const heading = page.getByRole("heading", { name: "Placering blandt de 98", exact: true });
  await expect(heading).toBeInViewport();
  // The section names the words the kommune page prints, so a reader can match them up.
  for (const t of ["(delt plads)", "efter takst alene", "takst + frokost"]) await expect(page.locator("main")).toContainText(t);
  await expect(page.getByRole("navigation", { name: "På denne side" }).getByRole("link", { name: "Placering blandt de 98" })).toHaveAttribute("href", "#placering");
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
  // The tab and the screen reader's page announcement name the dead end, not the home page's search title.
  await expect(page).toHaveTitle("Siden findes ikke | Kommunespænd");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^Adressen findes ikke/);
});
