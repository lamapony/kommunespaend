import { expect, test } from "@playwright/test";
import { kr, nameOf } from "./helpers";

// A monthly pay typed into the yearly field gave a confident wrong answer: 45.000 kr. is under the personfradrag after
// am-bidrag and beskæftigelsesfradrag, so every kommune came out as "Samme beløb". The total now asks, and one tap
// recalculates with ×12. Nothing changes without that tap.
test("a monthly-looking pay is asked about in the total, and the tap recalculates with the yearly amount", async ({ page }) => {
  await page.goto("/?a=461&b=751");
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf("751"));
  const pay = page.locator("#income-0");
  const note = page.getByTestId("monthly-note");

  await pay.fill("45.000");
  // Still typing: no question yet.
  await expect(note).toHaveCount(0);
  await pay.blur();
  await expect(note).toContainText(`Voksen 1: er ${kr(45_000)} lønnen om måneden? Feltet er løn om året.`);
  // The typed amount is what is calculated with until the reader says otherwise.
  await expect(pay).toHaveValue("45.000");

  // Same answer as typing the yearly pay by hand.
  await note.getByRole("button", { name: /Regn med 540\.000 kr\. om året/ }).click();
  await expect(pay).toHaveValue("540.000");
  await expect(note).toHaveCount(0);
  await expect(page.getByTestId("total")).toBeFocused();
  const ids = ["total-diff", "total-a", "total-b"];
  const viaButton = await Promise.all(ids.map((id) => page.getByTestId(id).textContent()));
  expect(viaButton.every(Boolean)).toBe(true);

  await pay.fill("540000");
  await pay.blur();
  for (const [i, id] of ids.entries()) await expect(page.getByTestId(id)).toHaveText(viaButton[i]!);
});

test("a yearly pay, the advanced taxable-income field and a field still being typed in are not asked about", async ({ page }) => {
  await page.goto("/");
  const pay = page.locator("#income-0");
  await pay.fill("480.000");
  await pay.blur();
  await expect(page.getByTestId("monthly-note")).toHaveCount(0);

  await pay.fill("45.000");
  await pay.blur();
  await expect(page.getByTestId("monthly-note")).toHaveCount(1);
  // Back in the field: the question waits.
  await pay.focus();
  await expect(page.getByTestId("monthly-note")).toHaveCount(0);
  await pay.blur();

  await page.getByLabel(/Avanceret/).check();
  await expect(page.getByTestId("monthly-note")).toHaveCount(0);
});

test("phone: the bottom bar says the pay may be monthly", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto("/");
  const pay = page.locator("#income-0");
  await pay.fill("45.000");
  await pay.blur();
  await expect(page.getByTestId("phone-total")).toContainText("Er lønnen skrevet om måneden?");
});
