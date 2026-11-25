import { expect, test } from "@playwright/test";
import { findKommune, nameOf, openPair } from "./helpers";

// When the reader has added a child or typed an amount, and every entered line is left out of the sum (missing care
// type, unlike lunch, or unreadable kroner input), the total panel must not ask them to type a household again, and
// the phone bar must appear while #total is off screen so tapping "Tilføj barn" is never silent.

test("missing care type with no pay: phone bar appears at once, and #total says no kroner difference can be calculated", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  // Samsø (741) has no vuggestue in RES88 2026 (F03 = '..'), and vuggestue is the default when adding a child;
  // fallback to dagpleje if every kommune publishes vuggestue after a refresh.
  const vugMissing = findKommune((c) => c.F03 === null, "741");
  const series = vugMissing ? ("vuggestue" as const) : ("dagpleje" as const);
  const b = vugMissing ?? findKommune((c) => c.F47 === null, "563");
  test.skip(!b, "every kommune publishes both vuggestue and dagpleje in this extract");
  const a = findKommune((c) => c[series === "vuggestue" ? "F03" : "F47"] !== null, "101", [b!])!;

  await openPair(page, a, b!);
  const total = page.getByTestId("total");
  const bar = page.getByTestId("phone-total");
  await expect(bar).toHaveCount(0);
  await expect(total).toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");

  await page.getByRole("button", { name: "Tilføj barn" }).click();
  if (series !== "vuggestue") await page.getByLabel("Barn 1", { exact: true }).selectOption(series);

  // On a 375 × 667 phone screen, #total is still below the fold after tapping "Tilføj barn", so the bar answers at once.
  await expect(total).not.toBeInViewport();
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Ingen forskel kan regnes ud");
  await expect(bar).toContainText("Intet er med i summen");
  await expect(bar).toContainText("Se summen");
  const box = (await bar.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Following "Se summen" brings #total into view, hides the bar, and shows the headline above the exclusion note.
  await bar.click();
  await expect(total).toBeInViewport();
  await expect(bar).toHaveCount(0);
  await expect(total).toContainText("Ingen forskel kan regnes ud");
  await expect(total).not.toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");
  await expect(page.getByTestId("excluded-note")).toBeVisible();

  // Once a valid pay is added, the partial sum replaces "Intet er med i summen" with "Ikke alt er med i summen".
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByLabel("Voksen 1: løn før skat om året").fill("480000");
  await expect(bar).toContainText("billigere om året");
  await expect(bar).toContainText("Ikke alt er med i summen");

  // Removing the child and clearing pay brings back the empty prompt and hides the bar.
  await page.getByLabel("Voksen 1: løn før skat om året").fill("");
  await page.getByRole("button", { name: "Fjern barn 1" }).click();
  await expect(bar).toHaveCount(0);
  await expect(total).toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");
});

test("lunch included opposite lunch not published with no pay: neither silent on phone nor asking to add a child", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const incl = findKommune((c) => c.F03 !== null && c.F58 === 0, "563");
  const unpub = findKommune((c) => c.F03 !== null && c.F58 === null, "510");
  test.skip(!incl || !unpub, "no pair with vuggestue lunch 0 opposite '..' in this extract");

  await openPair(page, incl!, unpub!);
  await page.getByRole("button", { name: "Tilføj barn" }).click();

  const bar = page.getByTestId("phone-total");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Ingen forskel kan regnes ud");
  await expect(bar).toContainText("Intet er med i summen");

  const total = page.getByTestId("total");
  await expect(total).toContainText("Ingen forskel kan regnes ud");
  await expect(total).not.toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");
  await expect(page.getByTestId("excluded-note")).toContainText(nameOf(incl!));
  await expect(page.getByTestId("excluded-note")).toContainText(nameOf(unpub!));
});

test("unreadable pay alone shows 'Ingen forskel kan regnes ud', while a half-typed amount never flashes it", async ({ page }) => {
  await openPair(page, "101", "147");
  const pay = page.getByLabel("Voksen 1: løn før skat om året");
  const total = page.getByTestId("total");
  const bar = page.getByTestId("phone-total");

  // Half-typed valid prefix before blur: still waiting for digits, not flagged.
  await pay.fill("500.");
  await expect(bar).toHaveCount(0);
  await expect(total).toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");

  // Unreadable input: flagged in both the phone bar and #total, without asking to type a pay again.
  await pay.fill("-50.000");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Ingen forskel kan regnes ud");
  await expect(bar).toContainText("Intet er med i summen");
  await expect(total).toContainText("Ingen forskel kan regnes ud");
  await expect(total).not.toContainText("Skriv jeres løn, tilføj et barn eller en grundværdi");
  await expect(page.getByTestId("invalid-note")).toHaveText("Voksen 1: lønnen kan ikke læses og er ikke regnet med.");
});
