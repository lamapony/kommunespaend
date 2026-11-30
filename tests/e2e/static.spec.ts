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
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("København: kommuneskat under hele landet");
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

test("all 98 kommune exports lead with a published finding and identify the place without JS", async () => {
  const { readFileSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  const descriptions = new Set<string>();
  const titles = new Set<string>();
  const previews = new Set<string>();
  for (const k of KOMMUNER) {
    const html = readFileSync(resolve(__dirname, `../../out/kommune/${slugOf(k.code)}.html`), "utf8");
    const title = html.match(/<title>(.*?)<\/title>/)![1];
    const preview = html.match(/<meta property="og:description" content="([^"]*)"/)![1];
    expect(titles.has(title)).toBe(false);
    expect(previews.has(preview)).toBe(false);
    titles.add(title);
    previews.add(preview);
    expect(html).toMatch(new RegExp(`<link rel="canonical" href="[^\"]*/kommune/${slugOf(k.code)}"`));
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    expect(scripts.some((s) => s["@type"] === "BreadcrumbList")).toBe(true);
    const place = scripts.find((s) => s["@type"] === "Place");
    expect(place.name).toBe(k.name);
    expect(place.identifier.value).toBe(k.code);
    expect(place.url).toMatch(new RegExp(`/kommune/${slugOf(k.code)}$`));
    expect(place.containedInPlace).toEqual({ "@type": "Country", name: "Danmark" });
    expect(descriptions.has(place.description)).toBe(false);
    descriptions.add(place.description);
    const rate = RAW.PSKAT.data[k.code].KOM;
    const national = RAW.PSKAT.data["000"].KOM;
    expect(rate).not.toBeNull();
    expect(national).not.toBeNull();
    const relation = rate! === national! ? "lig med" : rate! < national! ? "under" : "over";
    expect(html).toContain(`${k.name}: kommuneskat ${relation} hele landet</h1>`);
    expect(html).toContain(`Kommuneskat ${RAW.PSKAT.period} er ${pct(rate!)} mod ${pct(national!)} for hele landet`);
    expect(html).toContain("Det er satsen, ikke husstandens samlede udgifter.");
    expect(html).toContain(`href="/?a=${k.code}&amp;b=${k.code === "101" ? "147" : "101"}"`);
    for (const table of ["PSKAT", "RES88", "BOERN8"]) expect(html).toContain(`data-figure="${table}:${k.code}:`);
  }
});
