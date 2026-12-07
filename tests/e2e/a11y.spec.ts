import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillHousehold, findKommune, openComparator, openPair } from "./helpers";

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
  if (summary.length) console.log(`axe on ${page.url()}:\n${summary.join("\n")}`);
  expect(bad.map((v) => v.id), summary.join("\n")).toEqual([]);
}

/** Every visible interactive element is at least 44 × 44 px (checkboxes count via their 44 px label). */
async function tapTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a, button, input, select, [role=option]")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1 || getComputedStyle(e).visibility === "hidden") return false;
        if (e.closest("[hidden]")) return false;
        if (e instanceof HTMLInputElement && (e.type === "checkbox" || e.type === "radio")) {
          const l = e.closest("label")?.getBoundingClientRect();
          return !l || l.height < 44;
        }
        return r.height < 43.5 || r.width < 43.5;
      })
      .map((e) => `${e.tagName} "${(e.textContent || e.getAttribute("aria-label") || e.id).trim().slice(0, 40)}" ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`),
  );
  expect(small, small.join("\n")).toEqual([]);
}

async function noHorizontalScroll(page: Page) {
  const w = await page.evaluate(() => window.innerWidth);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
}

test("axe + tap targets + no overflow: empty comparator", async ({ page }) => {
  await openPair(page, "101", "147");
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

test("axe + tap targets + no overflow: full result with a missing care type", async ({ page }) => {
  await openPair(page, "101", "563");
  await fillHousehold(page, { children: ["dagpleje", "vuggestue"], land: "1500000" });
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

test("axe + tap targets + no overflow: invalid amount and a lunch rate missing in one kommune", async ({ page }) => {
  await openPair(page, "101", "510");
  await fillHousehold(page, { pay: ["-50.000"], church: [false], children: ["vuggestue", "boernehave"] });
  await page.getByLabel(/Grundværdi/).click();
  await expect(page.getByTestId("kr-invalid")).toBeVisible();
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

/**
 * A missing-cell text in a half-width column must wrap inside its card, not run past it (375 px). The kommune with a
 * missing care type comes from the extract (Haderslev's dagpleje when it is still '..'), and the cell must show its
 * missing marker first, so the test cannot pass on a published figure.
 */
test("missing-cell text wraps inside its column", async ({ page }) => {
  const series = "F47";
  const missing = findKommune((care) => care[series] === null, "510");
  test.skip(!missing, `no kommune has ${series} '..' in this extract`);
  const other = findKommune((care) => care[series] !== null, "101", [missing!])!;
  await openPair(page, other, missing!);
  const fig = page.locator(`[data-figure="RES88:${missing}:${series}"]`).first();
  await expect(fig).toHaveAttribute("data-missing", /.*/);
  await expect(fig).toHaveText("Findes ikke i kommunen");
  const col = fig.locator("xpath=ancestor::div[contains(@class,'border-l-2')][1]");
  const [f, c] = await Promise.all([fig.boundingBox(), col.boundingBox()]);
  expect(f!.x + f!.width).toBeLessThanOrEqual(c!.x + c!.width + 0.5);
});

test("axe: open combobox list", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByRole("combobox", { name: "Kommune A" }).fill("ho");
  await expect(page.getByRole("listbox", { name: "Kommune A" })).toBeVisible();
  await axe(page);
});

for (const path of ["/kommune/koebenhavn", "/kommune/fanoe", "/metode"]) {
  test(`axe + tap targets + no overflow: ${path}`, async ({ page }) => {
    await page.goto(path);
    await axe(page);
    await tapTargets(page);
    await noHorizontalScroll(page);
  });
}

/**
 * WCAG 2.4.7 Focus Visible: every Tab stop shows a ring of at least 2 px. A visually hidden input (sr-only radio)
 * cannot show its own, so its label must. Walks the page until focus comes back to an element already visited.
 */
for (const path of ["/", "/kommune/koebenhavn", "/metode"]) {
  test(`every keyboard stop shows a focus ring: ${path}`, async ({ page }) => {
    await (path === "/" ? openComparator(page) : page.goto(path));
    await page.locator("body").click({ position: { x: 1, y: 1 } });
    const stops: string[] = [];
    const hidden: string[] = [];
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press("Tab");
      const s = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        if (el.dataset.tabSeen) return { again: true } as const;
        el.dataset.tabSeen = "1";
        const ring = (e: Element) => {
          const cs = getComputedStyle(e);
          return cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 2;
        };
        const r = el.getBoundingClientRect();
        const tiny = r.width <= 2 || r.height <= 2;
        const label = el.closest("label");
        const shown = tiny ? !!label && label.getBoundingClientRect().height > 2 && ring(label) : ring(el);
        const name = `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || label?.textContent || el.textContent || el.id).trim().slice(0, 40)}"`;
        return { again: false, name, shown } as const;
      });
      if (!s || s.again) break;
      stops.push(s.name);
      if (!s.shown) hidden.push(s.name);
    }
    expect(stops.length, "no Tab stops found").toBeGreaterThan(3);
    expect(hidden, `focus not visible on:\n${hidden.join("\n")}`).toEqual([]);
  });
}

test("the adults switch shows its focus ring on the label, and arrow keys move it", async ({ page }) => {
  await openPair(page, "101", "147");
  const one = page.locator("label", { hasText: "1 voksen" });
  const two = page.locator("label", { hasText: "2 voksne" });
  await page.getByLabel(/Voksen 1:/).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("radio", { name: "1 voksen" })).toBeFocused();
  await expect(one).toHaveCSS("outline-style", "solid");
  await expect(one).toHaveCSS("outline-width", "3px");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "2 voksne" })).toBeChecked();
  await expect(two).toHaveCSS("outline-width", "3px");
  await expect(one).toHaveCSS("outline-style", "none");
});

// WCAG 1.4.10 Reflow: no horizontal scroll at 320 CSS px with a full result.
test("reflow at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPair(page, "157", "860");
  await fillHousehold(page, { children: ["boernehave"], land: "900000" });
  await noHorizontalScroll(page);
});

test("adding and removing children keeps keyboard focus on the form, never on the page body", async ({ page }) => {
  await openComparator(page);
  const focused = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim() || document.activeElement?.tagName);
  const add = page.getByRole("button", { name: "Tilføj barn" });

  // Each new child: focus moves to its care type, the next choice to make.
  for (let n = 1; n <= 4; n++) {
    await add.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByLabel(`Barn ${n}`, { exact: true })).toBeFocused();
  }
  // The add button is gone at four children, and focus did not fall back to <body>.
  await expect(add).toHaveCount(0);
  expect(await focused()).toBe("child-3");

  // Remove a middle child: the child now in that place gets focus (not a remove button that a second Enter would use).
  await page.getByLabel("Barn 2", { exact: true }).selectOption("sfo");
  await page.getByLabel("Barn 3", { exact: true }).selectOption("boernehave");
  await page.getByRole("button", { name: "Fjern barn 2" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Barn 2", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Barn 2", { exact: true })).toHaveValue("boernehave");

  // Remove the last child: the one above gets focus.
  await page.getByRole("button", { name: "Fjern barn 3" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Barn 2", { exact: true })).toBeFocused();

  // Remove every child: focus goes to the add button.
  await page.getByRole("button", { name: "Fjern barn 2" }).click();
  await page.getByRole("button", { name: "Fjern barn 1" }).click();
  await expect(page.getByRole("button", { name: "Tilføj barn" })).toBeFocused();
  await expect(page.getByText("Ingen børn tilføjet.")).toBeVisible();
});
