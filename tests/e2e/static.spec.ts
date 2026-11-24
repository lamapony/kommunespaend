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

test("every kommune page has a JSON-LD breadcrumb that matches the visible one and the canonical URL", async ({ page }) => {
  // Static HTML of all 98 pages: the breadcrumb must be in the served file, not added by client script.
  const names = new Set<string>();
  for (const f of readdirSync(path.join(out, "kommune")).filter((x) => x.endsWith(".html"))) {
    const html = readFileSync(path.join(out, "kommune", f), "utf8");
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)![1];
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const crumbs = blocks.filter((b) => b["@type"] === "BreadcrumbList");
    expect(crumbs, f).toHaveLength(1);
    const items = crumbs[0].itemListElement;
    expect(items.map((i: { position: number }) => i.position), f).toEqual([1, 2]);
    expect(items[0].item, f).toBe("https://kommunespaend.pages.dev/");
    expect(items[1].item, f).toBe(canonical);
    expect(KOMMUNER.some((k) => k.name === items[1].name), f).toBe(true);
    expect(html, f).toContain(`aria-label="Brødkrumme"`);
    names.add(items[1].name);
  }
  expect(names.size).toBe(98);
  await page.goto("/kommune/koebenhavn");
  const nav = page.getByRole("navigation", { name: "Brødkrumme" });
  await expect(nav.getByRole("link", { name: "Sammenlign kommuner" })).toHaveAttribute("href", "/");
  await expect(nav).toContainText("København");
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
