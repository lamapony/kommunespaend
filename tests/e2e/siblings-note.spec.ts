import { expect, test } from "@playwright/test";
import { fillHousehold, findKommune, openPair } from "./helpers";

// With two or more children's takster in the sum, the total says each is the full takst and that søskendetilskud is
// not in it, with a link to the method section. One child, or none, gets no note. Kommuner from the extract.
const both = (c: Record<string, number | null>) => c.F03 !== null && c.F50 !== null;

test("two children in the sum: the total says søskendetilskud is not in it", async ({ page }) => {
  const a = findKommune(both, "101")!;
  const b = findKommune(both, "147", [a])!;
  await openPair(page, a, b);

  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });
  await expect(page.getByTestId("total-diff")).toBeVisible();
  await expect(page.getByTestId("siblings-note")).toHaveCount(0); // one child: nothing to say

  await page.getByRole("button", { name: "Tilføj barn" }).click();
  await page.getByLabel("Barn 2", { exact: true }).selectOption("boernehave");
  const note = page.getByTestId("siblings-note");
  await expect(note).toHaveText(
    "Pasning er med som fuld takst for hvert af de 2 børn. Søskendetilskud er ikke regnet med, så mange familier betaler mindre. Mere om pasning",
  );
  await expect(note.getByRole("link", { name: "Mere om pasning" })).toHaveAttribute("href", "/metode#pasning");

  // Back to one child: the note goes.
  await page.getByRole("button", { name: "Fjern barn 2" }).click();
  await expect(page.getByTestId("siblings-note")).toHaveCount(0);
});

test("two children set to Ingen pasning are not counted as children in the sum", async ({ page }) => {
  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["none", "none"] });
  await expect(page.getByTestId("total-diff")).toBeVisible();
  await expect(page.getByTestId("siblings-note")).toHaveCount(0);
});
