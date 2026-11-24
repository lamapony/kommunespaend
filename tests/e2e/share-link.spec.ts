import { expect, test } from "@playwright/test";
import { fillHousehold, nameOf, openComparator, openPair } from "./helpers";

const PAY = "512345";
const LAND = "1987654";

test("copy link: the link holds only the pair, opens that pair and nothing typed", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openPair(page, "751", "461");
  await fillHousehold(page, { pay: [PAY], church: [true], children: ["vuggestue"], land: LAND });
  const total = page.getByTestId("total");
  await expect(total).toContainText("billigere om året");

  const button = page.getByRole("button", { name: "Kopiér link til sammenligningen" });
  const size = async () => {
    const b = (await total.boundingBox())!;
    return { width: b.width, height: b.height };
  };
  const before = await size();
  await button.click();
  await expect(page.getByRole("button", { name: "Linket er kopieret" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Linket er kopieret." })).toHaveCount(1);
  // Tapping never shifts the layout.
  expect(await size()).toEqual(before);

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(`${baseURL}/?a=751&b=461`);
  for (const secret of [PAY, LAND, "512.345", "1.987.654"]) expect(copied).not.toContain(secret);

  // A new pair starts from "Kopiér link" again.
  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(button).toBeVisible();

  const other = await context.newPage();
  await openComparator(other, copied);
  await expect(other.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("751"));
  await expect(other.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf("461"));
  await expect(other.getByLabel("Voksen 1: løn før skat om året")).toHaveValue("");
  await expect(other.getByLabel(/Grundværdi/)).toHaveValue("");
});

test("copy link on the default pair links that pair explicitly", async ({ page, context, baseURL }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openComparator(page);
  await page.getByRole("button", { name: "Kopiér link til sammenligningen" }).click();
  await expect(page.getByRole("button", { name: "Linket er kopieret" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${baseURL}/?a=101&b=147`);
});

test("when copying is blocked, the reader is pointed to the address bar, which holds the pair", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) } });
    document.execCommand = () => false;
  });
  await openComparator(page);
  const total = page.getByTestId("total");
  const size = async () => {
    const b = (await total.boundingBox())!;
    return { width: b.width, height: b.height };
  };
  const before = await size();
  await page.getByRole("button", { name: "Kopiér link til sammenligningen" }).click();
  await expect(page.getByTestId("share-manual")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Kopiér adressen fra adresselinjen" })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Kopiér link til sammenligningen" })).toBeFocused();
  expect(await size()).toEqual(before);
  await expect(page).toHaveURL(/\/\?a=101&b=147$/);
});

test("no copy link when the same kommune is on both sides", async ({ page }) => {
  await openComparator(page, "/?a=101&b=101");
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf("101"));
  await expect(page.getByTestId("share")).toHaveCount(0);
});
