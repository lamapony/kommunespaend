import { expect, test } from "@playwright/test";
import { fillHousehold, nameOf, openPair } from "./helpers";

// The household the reader typed survives a trip to another page of the site in the same tab, but is never stored:
// a reload starts empty (privacy.spec.ts checks storage, cookies and requests).

const PAY = "Voksen 1: løn før skat om året";
const PAY2 = "Voksen 2: løn før skat om året";

test("back from 'Sådan regner vi': the household and the answer are still there", async ({ page }) => {
  await openPair(page, "461", "751");
  await fillHousehold(page, { pay: ["480000", "395000"], church: [true, false], children: ["boernehave"], land: "1200000" });
  const total = page.getByTestId("total");
  await expect(total).toContainText("billigere om året");
  const before = (await total.textContent()) ?? "";

  await page.getByTestId("block-skat").getByRole("link", { name: "Sådan regner vi" }).click();
  await expect(page).toHaveURL(/\/metode/);
  await page.goBack();

  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("461"));
  await expect(page.getByLabel(PAY)).toHaveValue("480.000");
  await expect(page.getByLabel(PAY2)).toHaveValue("395.000");
  await expect(page.getByLabel("Voksen 1 er medlem af folkekirken")).toBeChecked();
  await expect(page.getByLabel("Voksen 2 er medlem af folkekirken")).not.toBeChecked();
  await expect(page.getByLabel("Barn 1", { exact: true })).toHaveValue("boernehave");
  await expect(page.getByLabel(/Grundværdi/)).toHaveValue("1.200.000");
  await expect(total).toHaveText(before);
});

test("unreadable input comes back as typed and is still named as not counted", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByLabel(PAY).fill("480000");
  await page.getByLabel(/Grundværdi/).fill("abc");
  await page.getByLabel(/Grundværdi/).blur();
  await expect(page.getByTestId("invalid-note")).toContainText("Grundværdien kan ikke læses");

  await page.getByRole("banner").getByRole("link", { name: "Metode og kilder" }).click();
  await expect(page).toHaveURL(/\/metode/);
  await page.goBack();

  await expect(page.getByLabel(/Grundværdi/)).toHaveValue("abc");
  await expect(page.getByTestId("invalid-note")).toContainText("Grundværdien kan ikke læses");
});

test("via a kommune page to a new pair: the household carries over and is priced for that pair", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByLabel(PAY).fill("520000");
  await page.getByText("Alle 98 kommuner").click();
  await page.getByRole("link", { name: nameOf("751"), exact: true }).click();
  await expect(page).toHaveURL(/\/kommune\//);
  await page.getByRole("link", { name: `Sammenlign ${nameOf("751")}` }).click();

  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("751"));
  await expect(page.getByLabel(PAY)).toHaveValue("520.000");
  await expect(page.getByTestId("total")).toContainText("billigere om året");
});

test("a reload starts with an empty household", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByLabel(PAY).fill("520000");
  await page.getByRole("button", { name: "Tilføj barn" }).click();
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("101"));
  await expect(page.getByLabel(PAY)).toHaveValue("");
  await expect(page.getByText("Ingen børn tilføjet.")).toBeVisible();
});
