import { expect, test } from "@playwright/test";
import { fillHousehold, nameOf, openPair } from "./helpers";

// The tab title names the compared pair once the URL carries one, so tabs, bookmarks and history tell comparisons
// apart. The plain home page keeps its search title. Only kommune names, never what the reader typed.
const HOME = "Kommuneskat, daginstitution pris og grundskyld: sammenlign to kommuner | Kommunespænd";
const pair = (a: string, b: string) => `${nameOf(a)} eller ${nameOf(b)}: forskel om året | Kommunespænd`;

test("plain home keeps the search title after hydration", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("101"));
  await expect(page).toHaveTitle(HOME);
});

test("a pair link names the pair; picking and swapping keep the title in step", async ({ page }) => {
  await openPair(page, "461", "751");
  await expect(page).toHaveTitle(pair("461", "751"));

  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(page).toHaveTitle(pair("751", "461"));

  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("frederiksb");
  await page.getByRole("option", { name: "Frederiksberg" }).click();
  await expect(page).toHaveURL(/\?a=751&b=147$/);
  await expect(page).toHaveTitle(pair("751", "147"));
});

test("picking a kommune on the plain home names the pair", async ({ page }) => {
  await page.goto("/");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.click();
  await a.fill("odense");
  await page.getByRole("option", { name: "Odense" }).click();
  await expect(page).toHaveTitle(pair("461", "147"));
});

test("the kommune page button opens a tab titled with its pair", async ({ page }) => {
  await page.goto("/kommune/odense");
  await page.getByRole("link", { name: /^Sammenlign Odense/ }).click();
  await expect(page).toHaveURL(/\?a=461&b=\d{3}$/);
  const b = new URL(page.url()).searchParams.get("b")!;
  await expect(page).toHaveTitle(pair("461", b));
});

test("nothing typed goes into the title", async ({ page }) => {
  await openPair(page, "461", "751");
  await fillHousehold(page, { pay: ["512345"], church: [true], children: ["vuggestue"], land: "1234567" });
  await expect(page.getByTestId("total-diff")).toBeVisible();
  const title = await page.title();
  expect(title).toBe(pair("461", "751"));
  expect(title).not.toMatch(/\d/);
});

test("leaving for another page gives that page its own title", async ({ page }) => {
  await openPair(page, "461", "751");
  await expect(page).toHaveTitle(pair("461", "751"));
  await page.getByRole("navigation", { name: "Hovedmenu" }).getByRole("link", { name: "Metode og kilder" }).click();
  await expect(page).toHaveURL(/\/metode$/);
  await expect(page).toHaveTitle(/^Metode og kilder/);
  await page.goBack();
  await expect(page).toHaveTitle(pair("461", "751"));
});
