import { expect, test } from "@playwright/test";
import { nameOf } from "./helpers";

// A shared link whose kommune code names no kommune (cut short in a chat, mistyped) must say so, not silently show
// another kommune as if the link had asked for it.

test("a link with an unknown code for kommune A says so, and picking a kommune clears it", async ({ page }) => {
  await page.goto("/?a=75&b=461");
  const b = page.getByRole("combobox", { name: "Kommune B" });
  await expect(b).toHaveValue(nameOf("461"));
  const note = page.getByTestId("unknown-link-note");
  await expect(note).toHaveText(
    `Linket har en kode for kommune A, som ikke passer til nogen af de 98 kommuner. Derfor står ${nameOf("101")} her i stedet. Vælg kommune A herunder.`,
  );
  // The code from the link is never echoed on the page.
  await expect(note).not.toContainText("75");

  // Byt om: the unknown side moves with the kommune it refers to.
  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(note).toContainText("kode for kommune B");
  await expect(note).toContainText(`Derfor står ${nameOf("101")} her`);

  const field = page.getByRole("combobox", { name: "Kommune B" });
  await field.fill("Aarhus");
  await page.getByRole("option", { name: "Aarhus" }).click();
  await expect(field).toHaveValue("Aarhus");
  await expect(note).toHaveCount(0);
});

test("a link with two unknown codes names both sides", async ({ page }) => {
  await page.goto("/?a=1&b=abc");
  await expect(page.getByTestId("unknown-link-note")).toContainText("koder for kommune A og B");
});

test("a link with known codes shows no note", async ({ page }) => {
  await page.goto("/?a=751&b=461");
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("751"));
  await expect(page.getByTestId("unknown-link-note")).toHaveCount(0);
});
