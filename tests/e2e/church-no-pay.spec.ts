import { expect, test } from "@playwright/test";
import { fillHousehold, openPair } from "./helpers";

// A church member with no pay in the sum pays no kirkeskat. The Skat block must not say that no adult is a member,
// and the kirkeskat line names only the adults it is charged for.
test.describe("Skat block: a folkekirken member with no pay", () => {
  test.beforeEach(async ({ page }) => {
    await openPair(page, "101", "147");
  });

  test("member without pay: no 'ingen voksne er medlem', says why kirkeskat is out", async ({ page }) => {
    await fillHousehold(page, { pay: ["500000", ""], church: [false, true] });
    const block = page.getByTestId("block-skat");
    await expect(page.locator('[data-line="kommuneskat"]')).toHaveCount(1);
    await expect(page.locator('[data-line="kirkeskat"]')).toHaveCount(0);
    await expect(block).not.toContainText("Ingen voksne er medlem af folkekirken");
    await expect(page.getByTestId("church-no-pay")).toHaveText(
      "Voksen 2 er medlem af folkekirken, men har ingen løn i summen, så kirkeskat er ikke med.",
    );
  });

  test("two members, one without pay: the line names voksen 1 only", async ({ page }) => {
    await fillHousehold(page, { pay: ["500000", ""], church: [true, true] });
    const line = page.locator('[data-line="kirkeskat"]');
    await expect(line.getByRole("heading")).toHaveText("Kirkeskat (voksen 1)");
    await expect(page.getByTestId("church-no-pay")).toHaveText(
      "Voksen 2 er medlem af folkekirken, men har ingen løn i summen, så kirkeskat for voksen 2 er ikke med.",
    );
  });

  test("both with pay: no note", async ({ page }) => {
    await fillHousehold(page, { pay: ["500000", "400000"], church: [true, true] });
    await expect(page.locator('[data-line="kirkeskat"]').getByRole("heading")).toHaveText("Kirkeskat (voksen 1 og 2)");
    await expect(page.getByTestId("church-no-pay")).toHaveCount(0);
  });
});
