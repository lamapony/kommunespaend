import { expect, test } from "@playwright/test";
import { KOMMUNER, RAW, fillHousehold, findKommune, kr, nameOf, num, openPair, pct, sourceText } from "./helpers";

// Live-data expectations are derived from data/statbank (the refreshed extract), never typed in, so the weekly
// data refresh can update a rate without editing tests. Fixed arithmetic lives in tests/unit/model.test.ts.
const TAX = RAW.PSKAT.data;
const CARE = RAW.RES88.data;
/** Municipal tax base for gross pay, 2026 rules (docs/MODEL.md): 500.000 → 339.500, 450.000 → 299.425. */
const BASE_500K = 339_500;
const BASE_450K = 299_425;

test("happy path at 375 px: pick København and Frederiksberg by typing, see per-line and total difference", async ({ page }) => {
  await page.goto("/");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.click();
  await a.fill("køb");
  await expect(page.getByRole("option", { name: "København" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(a).toHaveValue("København");

  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("frederiksb");
  await page.getByRole("option", { name: "Frederiksberg" }).click();
  await expect(b).toHaveValue("Frederiksberg");
  await expect(page).toHaveURL(/\?a=101&b=147$/);

  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"], land: "2000000" });

  // Tax-rate inputs equal the PSKAT cells.
  const k = page.locator('[data-line="kommuneskat"]');
  await expect(k.locator('[data-figure="PSKAT:101:KOM"]')).toHaveText(pct(TAX["101"].KOM!));
  await expect(k.locator('[data-figure="PSKAT:147:KOM"]')).toHaveText(pct(TAX["147"].KOM!));
  // docs/MODEL.md, case 1: 339.500 kr. × the kommuneskat rate (79.409 kr. at 23,39 %, 83.178 kr. at 24,50 %).
  await expect(k.locator("[data-computed]").first()).toHaveText(kr((BASE_500K * TAX["101"].KOM!) / 100));
  await expect(k.locator("[data-computed]").nth(1)).toHaveText(kr((BASE_500K * TAX["147"].KOM!) / 100));

  const lines = page.getByTestId("line");
  await expect(lines).toHaveCount(3); // kommuneskat, vuggestue (with its lunch), grundskyld
  const total = page.getByTestId("total");
  await expect(total).toContainText(/(København|Frederiksberg) er/);
  await expect(total).toContainText("billigere om året");
  // Kbh − Frb: skat + vuggestue + frokost (only when both publish it) + grundskyld on 80 % of 2.000.000 kr. Each
  // kommune's line amount is the whole-kroner figure on screen, so the total is the sum of the shown differences.
  const lunchBoth = CARE["101"].F58 !== null && CARE["147"].F58 !== null;
  const r = Math.round;
  const expected =
    r((BASE_500K * TAX["101"].KOM!) / 100) - r((BASE_500K * TAX["147"].KOM!) / 100) +
    (CARE["101"].F03! - CARE["147"].F03!) +
    (lunchBoth ? CARE["101"].F58! - CARE["147"].F58! : 0) +
    r((1_600_000 * TAX["101"].GRUND!) / 1000) - r((1_600_000 * TAX["147"].GRUND!) / 1000);
  const shown = num((await page.getByTestId("total-diff").textContent())!);
  expect(shown).toBe(Math.abs(expected));
});

test("a care type that does not exist ('..') says so and leaves the total", async ({ page }) => {
  // Fanø (563) has no dagpleje in RES88 2026 (F47 = '..'); after a refresh, any kommune without dagpleje.
  const a = findKommune((c) => c.F47 !== null, "101")!;
  const b = findKommune((c) => c.F47 === null, "563");
  test.skip(!b, "every kommune publishes a dagpleje rate in this extract");
  await openPair(page, a, b!);
  await fillHousehold(page, { pay: ["450000"], church: [false], children: ["dagpleje"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.locator(`[data-figure="RES88:${b}:F47"]`)).toHaveText("Findes ikke i kommunen");
  await expect(line.getByTestId("line-excluded")).toContainText("Ikke med i summen");
  // v2: the breakdown lists the left-out child with its reason, once; the note under the totals does not repeat it.
  await expect(page.getByTestId("breakdown-out")).toHaveText(new RegExp(`dagpleje: ikke med i summen\\. ${nameOf(b!)} har ikke dagpleje\\.$`));
  await expect(page.getByTestId("excluded-note")).toHaveCount(0);
  // Total = the kommuneskat line only: grundlag for 450.000 kr. is 299.425 kr. (docs/MODEL.md steps).
  const expected = Math.abs(Math.round((BASE_450K * TAX[b!].KOM!) / 100) - Math.round((BASE_450K * TAX[a].KOM!) / 100));
  if (expected > 0) expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(expected);
});

test("lunch 0 is shown as included, not as a price or as missing", async ({ page }) => {
  const b = findKommune((c) => c.F03 !== null && c.F58 === 0, "563");
  test.skip(!b, "no kommune publishes vuggestue lunch as included (0) in this extract");
  await openPair(page, "101", b!);
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  await expect(page.locator(`[data-line="barn1-pasning"] [data-figure="RES88:${b}:F58"]`)).toHaveText("inkl. frokost");
});

test("combobox works with the keyboard and swap keeps the URL in sync", async ({ page }) => {
  await openPair(page, "101", "147");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.focus();
  await page.keyboard.type("aar");
  await expect(a).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(a).toHaveValue(/^Aa/);
  await page.keyboard.press("Escape");
  const chosen = await a.inputValue();
  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(chosen);
  await expect(page).toHaveURL(/\?a=147&b=\d{3}$/);
});

test("rates are shown before any input, each with its source", async ({ page }) => {
  await openPair(page, "101", "147");
  await expect(page.getByTestId("block-skat").locator('[data-figure="PSKAT:101:KOM"]')).toHaveText(pct(TAX["101"].KOM!));
  await expect(page.getByTestId("block-skat").getByTestId("source")).toHaveText(sourceText("PSKAT"));
  await expect(page.getByTestId("block-2027")).toContainText("er et lovforslag, ikke en vedtaget lov");
});

test("picking the other side's kommune swaps the pair, so one kommune is never compared with itself", async ({ page }) => {
  await openPair(page, "101", "147");
  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("københavn");
  await page.getByRole("option", { name: "København" }).click();
  await expect(page).toHaveURL(/\?a=147&b=101$/);
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue("Frederiksberg");
  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });
  for (const line of ["kommuneskat", "barn1-pasning"]) {
    await expect(page.locator(`[data-line="${line}"] .border-l-2`)).toHaveCount(2);
  }
  // A shared address with the same kommune twice, or only one kommune, gets a second, different kommune.
  await page.goto("/?a=101&b=101");
  await expect(page).toHaveURL(/\?a=101&b=147$/);
  await page.goto("/?a=147");
  await expect(page).toHaveURL(/\?a=147&b=101$/);
});

test("lunch missing in one kommune: preview, row, bar and total all compare the takst only (København vs Haderslev)", async ({ page }) => {
  // Review of #1: København publishes vuggestue lunch (8.808 kr.), Haderslev (510) does not ('..'). After a refresh,
  // any such pair from the extract.
  const a = findKommune((c) => c.F03 !== null && c.F58 !== null && c.F58 > 0, "101")!;
  const b = findKommune((c) => c.F03 !== null && c.F58 === null, "510", [a]);
  test.skip(!b, "every kommune with vuggestue publishes its lunch rate in this extract");
  const gap = CARE[b!].F03! - CARE[a].F03!; // 459 kr. for København vs Haderslev in RES88 2026
  const cheaper = gap > 0 ? nameOf(a) : nameOf(b!);
  const bar = gap === 0 ? "Samme beløb (kun takst)" : `${cheaper} er ${kr(Math.abs(gap))} billigere (kun takst)`;
  await openPair(page, a, b!);

  // Empty state: the vuggestue preview row.
  const block = page.getByTestId("block-pasning");
  const row = block.locator("div.border-t").filter({ has: page.getByRole("heading", { name: /^Vuggestue/ }) });
  await expect(row.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b!].F03!)]);
  await expect(row.getByTestId("bar-text")).toHaveText(bar);
  await expect(row.locator(`[data-figure="RES88:${b}:F58"]`)).toHaveText("Ikke offentliggjort");
  await expect(row.getByTestId("line-excluded")).toHaveText(`Kun taksten sammenlignes, fordi frokosttaksten for ${nameOf(b!)} ikke er offentliggjort.`);

  // One child: the same figures, and the total is the same takst difference.
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b!].F03!)]);
  await expect(line.getByTestId("bar-text")).toHaveText(bar);
  await expect(page.getByTestId("total-a")).toHaveText(kr(CARE[a].F03!));
  await expect(page.getByTestId("total-b")).toHaveText(kr(CARE[b!].F03!));
  await expect(page.getByTestId("excluded-note")).toHaveText(`Barn 1: kun taksten er med, fordi frokosttaksten for ${nameOf(b!)} ikke er offentliggjort.`);
  await expect(page.getByTestId("total-parts")).toHaveText("Pasning i alt for jeres husstand, pasning til fuld takst før tilskud. Vejledende.");
  if (gap !== 0) {
    await expect(page.getByTestId("total")).toContainText(`${cheaper} er`);
    expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(Math.abs(gap));
  }
});

test("lunch included opposite lunch not published: the child is not compared, in both orientations (Fanø vs Haderslev)", async ({ page }) => {
  // Review of #2: Fanø's vuggestue takst includes lunch (F58 = 0), Haderslev does not publish its lunch rate ('..').
  // "Kun takst" would compare a takst with lunch to one that may be without, so no verdict and no part of the total.
  const incl = findKommune((c) => c.F03 !== null && c.F58 === 0, "563");
  const unpub = findKommune((c) => c.F03 !== null && c.F58 === null, "510");
  test.skip(!incl || !unpub, "no pair with vuggestue lunch 0 opposite '..' in this extract");
  const reason = `I ${nameOf(incl!)} er frokost med i taksten, men frokosttaksten for ${nameOf(unpub!)} er ikke offentliggjort, så taksterne dækker ikke det samme.`;
  for (const [a, b] of [
    [incl!, unpub!],
    [unpub!, incl!],
  ]) {
    await openPair(page, a, b);
    // Empty state: the published takster, no bar, the reason.
    const row = page.getByTestId("block-pasning").locator("div.border-t").filter({ has: page.getByRole("heading", { name: /^Vuggestue/ }) });
    await expect(row.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b].F03!)]);
    await expect(row.getByTestId("bar-text")).toHaveCount(0);
    // Round 3: the unpublished lunch cell is the audited figure inside the one amber sentence (shown in lower case).
    await expect(row.getByTestId("line-excluded")).toHaveText(`Kan ikke sammenlignes: ${reason}`, { useInnerText: true });
    await expect(row.getByTestId("line-excluded").locator(`[data-figure="RES88:${unpub}:F58"]`)).toHaveAttribute("data-missing", "");

    // One child plus a salary: only the tax is in the total, the child is named with the reason.
    await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });
    const line = page.locator('[data-line="barn1-pasning"]');
    await expect(line.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b].F03!)]);
    await expect(line.locator(`[data-figure="RES88:${incl}:F58"]`)).toHaveText("inkl. frokost");
    await expect(line.locator(`[data-figure="RES88:${unpub}:F58"]`)).toHaveText("Ikke offentliggjort");
    await expect(line.getByTestId("bar-text")).toHaveCount(0);
    await expect(line.getByTestId("line-excluded")).toHaveText(`Ikke med i summen: ${reason}`, { useInnerText: true });
    // One missing-data block per child: no second amber note under the column.
    await expect(line.locator(".border-warn")).toHaveCount(1);
    // v2: the reason is said once in the panel, in the breakdown's left-out row (no second note under the totals).
    await expect(page.getByTestId("excluded-note")).toHaveCount(0);
    await expect(page.getByTestId("total-parts")).toHaveText("Skat i alt for jeres husstand. Vejledende.");
    // Round 2 critic: the headline says what the amount covers when a child is left out.
    await expect(page.getByTestId("total-sentence")).toContainText(/billigere om året i skat$|Samme beløb i begge kommuner i skat$/);
    // The breakdown lists the child too, as left out, so it accounts for everything typed.
    // The gist here; the full reason with the unpublished cell is the child's own sentence under Pasning (checked above).
    await expect(page.getByTestId("breakdown-out")).toHaveText(/^Barn 1\s*vuggestue: ikke med i summen\. Taksterne dækker ikke det samme \(frokost\), se Pasning\.$/);
    const taxGap = Math.abs(Math.round((BASE_500K * TAX[a].KOM!) / 100) - Math.round((BASE_500K * TAX[b].KOM!) / 100));
    if (taxGap > 0) expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(taxGap);
  }
});

test("two children left out for the same reason are named once in the total", async ({ page }) => {
  const sameSide = (c: Record<string, number | null>) => c.F03 !== null && c.F50 !== null;
  const incl = findKommune((c) => sameSide(c) && c.F58 === 0 && c.F59 === 0, "563");
  const unpub = findKommune((c) => sameSide(c) && c.F58 === null && c.F59 === null, "510");
  test.skip(!incl || !unpub, "no pair with both lunch series 0 opposite '..' in this extract");
  await openPair(page, incl!, unpub!);
  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue", "boernehave"] });
  await expect(page.locator('[data-line="barn2-pasning"]').getByTestId("line-excluded")).toHaveText(
    `Ikke med i summen: frokosttaksten for ${nameOf(unpub!)} er ikke offentliggjort.`,
    { useInnerText: true },
  );
  // v2: the breakdown lists both children; the second refers to the first instead of repeating the reason.
  const out = page.getByTestId("breakdown-out");
  await expect(out).toHaveCount(2);
  await expect(out.nth(0)).toContainText("vuggestue: ikke med i summen. Taksterne dækker ikke det samme (frokost), se Pasning.");
  await expect(page.locator('[data-line="barn1-pasning"]').getByTestId("line-excluded")).toContainText(
    `I ${nameOf(incl!)} er frokost med i taksten, men frokosttaksten for ${nameOf(unpub!)} er ikke offentliggjort, så taksterne dækker ikke det samme.`,
    { useInnerText: true },
  );
  await expect(out.nth(1)).toContainText("børnehave: ikke med i summen. Af samme grund.");
  await expect(page.getByTestId("excluded-note")).toHaveCount(0);
});

test("a care type missing in both kommuner names both", async ({ page }) => {
  const a = findKommune((c) => c.F47 === null, "563");
  const b = a && findKommune((c) => c.F47 === null, "510", [a]);
  test.skip(!a || !b, "fewer than two kommuner without dagpleje in this extract");
  await openPair(page, a!, b!);
  const row = page.getByTestId("block-pasning").locator("div.border-t").filter({ has: page.getByRole("heading", { name: /^Dagpleje/ }) });
  await expect(row.getByTestId("line-excluded")).toHaveText(`Kan ikke sammenlignes: Hverken ${nameOf(a!)} eller ${nameOf(b!)} har dagpleje.`);
});

test("selected care bars are scaled from the takst + frokost difference they show", async ({ page }) => {
  // Review of #2: bars were scaled from the largest single model line, so a row showing care + lunch could be
  // clipped to the width of a smaller row. Pick a pair where a combined row is larger than every single line.
  const rows = [["F03", "F58"], ["F50", "F59"]] as const;
  const gaps = (a: string, b: string) => {
    const single: number[] = [];
    const shown: number[] = [];
    for (const [c, l] of rows) {
      if (CARE[a][c] === null || CARE[b][c] === null) return null;
      const lunch = CARE[a][l] !== null && CARE[b][l] !== null ? CARE[a][l]! - CARE[b][l]! : 0;
      single.push(CARE[a][c]! - CARE[b][c]!, lunch);
      shown.push(CARE[a][c]! - CARE[b][c]! + lunch);
    }
    return { single, shown };
  };
  const clips = (a: string, b: string) => {
    const g = gaps(a, b);
    return !!g && Math.max(...g.shown.map(Math.abs)) > 1.1 * Math.max(...g.single.map(Math.abs)) && g.shown.every((x) => Math.abs(x) > 0);
  };
  const codes = KOMMUNER.map((k) => k.code);
  const pair = clips("101", "155") ? ["101", "155"] : codes.flatMap((a) => codes.map((b) => [a, b])).find(([a, b]) => a !== b && clips(a, b));
  test.skip(!pair, "no pair where a combined care row exceeds every single line in this extract");
  const [a, b] = pair!;
  await openPair(page, a, b);
  await fillHousehold(page, { pay: [], children: ["vuggestue", "boernehave"] });
  const shown = gaps(a, b)!.shown;
  const max = Math.max(...shown.map(Math.abs));
  for (const [i, gap] of shown.entries()) {
    const line = page.locator(`[data-line="barn${i + 1}-pasning"]`);
    const [bar, track] = await Promise.all([line.getByTestId("bar").boundingBox(), line.getByTestId("bar-track").boundingBox()]);
    const ratio = bar!.width / (track!.width / 2);
    expect(Math.abs(ratio - Math.abs(gap) / max), `barn${i + 1}: ${gap} of ${max}, bar at ${ratio.toFixed(3)} of half the track`).toBeLessThan(0.02);
  }
});

test("a pasted amount is read as a Danish amount or refused, never re-read as another number", async ({ page }) => {
  await openPair(page, "101", "147");
  const pay = page.getByLabel("Voksen 1: løn før skat om året");
  // Valid paste with øre and suffix: 500.000 kr., the hand-computed case 1 (339.500 kr. base).
  await pay.fill("500.000,00 kr.");
  await pay.blur();
  await expect(pay).toHaveValue("500.000");
  const k = page.locator('[data-line="kommuneskat"] [data-computed]');
  await expect(k.first()).toHaveText(kr((BASE_500K * TAX["101"].KOM!) / 100));
  await expect(page.getByTestId("kr-invalid")).toHaveCount(0);

  // Negative salary: flagged, left out, kept as typed.
  await pay.fill("-50.000");
  await pay.blur();
  await expect(pay).toHaveValue("-50.000");
  await expect(pay).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("kr-invalid")).toHaveCount(1);
  await expect(page.locator('[data-line="kommuneskat"]')).toHaveCount(0);
  await expect(page.getByTestId("kr-invalid")).toContainText("Beløbet kan ikke være negativt.");
  await expect(page.getByTestId("invalid-note")).toHaveText("Voksen 1: lønnen kan ikke læses og er ikke regnet med.");

  // Land value: an English-style amount is refused, a Danish one is used.
  const land = page.getByLabel(/Grundværdi/);
  await pay.fill("");
  await land.fill("2,000,000.00");
  await land.blur();
  await expect(land).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator('[data-line="grundskyld"]')).toHaveCount(0);
  await land.fill("2.000.000,00 kr.");
  await land.blur();
  await expect(land).toHaveValue("2.000.000");
  await expect(page.locator('[data-line="grundskyld"] [data-computed]').first()).toHaveText(kr((1_600_000 * TAX["101"].GRUND!) / 1000));
  await expect(page.getByTestId("kr-invalid")).toHaveCount(0);
  await expect(page.getByTestId("invalid-note")).toHaveCount(0);
});

test("neither kommune publishes the lunch rate: takst only, plural wording", async ({ page }) => {
  const a = findKommune((c) => c.F03 !== null && c.F58 === null, "510");
  const b = a && findKommune((c) => c.F03 !== null && c.F58 === null, "390", [a]);
  test.skip(!a || !b, "fewer than two kommuner without a published vuggestue lunch rate in this extract");
  await openPair(page, a!, b!);
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.getByTestId("line-excluded")).toHaveText(`Kun taksten sammenlignes, fordi frokosttaksterne for ${nameOf(a!)} og ${nameOf(b!)} ikke er offentliggjort.`);
  await expect(page.getByTestId("excluded-note")).toHaveText(`Barn 1: kun taksten er med, fordi frokosttaksterne for ${nameOf(a!)} og ${nameOf(b!)} ikke er offentliggjort.`);
});

test("the total explains itself: one breakdown line per compared row, both columns add up to the headline", async ({ page }) => {
  // Round 2 critic: the headline pointed one way and the first row the other, with nothing in between.
  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: ["520000", "410000"], church: [true, false], children: ["vuggestue", "boernehave"], land: "1500000" });
  await page.locator("body").click({ position: { x: 1, y: 1 } });
  const table = page.getByTestId("breakdown");
  const rows = page.getByTestId("breakdown-row");
  const lines = page.getByTestId("line");
  await expect(rows).toHaveCount(await lines.count());
  const sums = [0, 0];
  for (let i = 0; i < (await rows.count()); i++) {
    const cells = (await rows.nth(i).locator("td").allTextContents()).map((t) => t.replace(/\u00a0/g, " ").trim());
    const side = cells[0] ? 0 : 1; // the amount sits in the column of the kommune where the line is cheaper
    const amount = num(cells[side]);
    expect(cells[1 - side]).toBe("");
    sums[side] += amount;
    // Same amount and the same cheaper kommune as the row's own bar sentence.
    const bar = (await lines.nth(i).getByTestId("bar-text").textContent())!.replace(/\u00a0/g, " ");
    expect(bar).toContain(`${nameOf(side ? "147" : "101")} er ${kr(amount)} billigere`);
  }
  await expect(table.getByTestId("breakdown-sum-a")).toHaveText(sums[0] ? kr(sums[0]) : "");
  await expect(table.getByTestId("breakdown-sum-b")).toHaveText(sums[1] ? kr(sums[1]) : "");
  const net = num((await page.getByTestId("total-diff").textContent())!);
  expect(Math.abs(sums[0] - sums[1])).toBe(net);
  await expect(table.getByTestId("breakdown-net")).toContainText(kr(net));
  // Each kommune's "I alt" is the sum of its shown line amounts, and the difference of the two is the headline.
  expect(Math.abs(num((await page.getByTestId("total-a").textContent())!) - num((await page.getByTestId("total-b").textContent())!))).toBe(net);
});

test("phone bar: the live answer stays in view while the household is typed below the total", async ({ page }) => {
  await openPair(page, "101", "147");
  // v2: the answer panel sits right under the pair, so at the top there is no bar; its own button is the prompt.
  await expect(page.getByTestId("phone-prompt")).toHaveCount(0);
  // Scrolled past the answer, before any input: a prompt that says where the answer will appear and goes to the field.
  await page.getByTestId("block-skat").scrollIntoViewIfNeeded();
  await page.getByTestId("phone-prompt").click();
  await expect(page.getByLabel("Voksen 1: løn før skat om året")).toBeFocused();
  await fillHousehold(page, { pay: ["520000"], church: [false] });
  await page.getByTestId("block-normering").scrollIntoViewIfNeeded();
  const bar = page.getByTestId("phone-total");
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("billigere om året");
  await expect(page.getByTestId("phone-prompt")).toHaveCount(0);
  expect(num((await bar.locator(".num").textContent())!)).toBe(num((await page.getByTestId("total-diff").textContent())!));
});

// v2 round 2 review: the answer panel never contradicts the rows, and each breakdown row leads to its evidence.
test("only an uncomparable child typed: the panel names the reason and does not ask for a child", async ({ page }) => {
  const a = findKommune((c) => c.F47 === null, "563")!;
  const b = findKommune((c) => c.F47 === null, "510", [a]);
  test.skip(!b, "needs two kommuner without dagpleje");
  await openPair(page, a, b!);
  await page.getByRole("button", { name: "Tilføj barn" }).click();
  await page.getByLabel("Barn 1", { exact: true }).selectOption("dagpleje");
  const total = page.getByTestId("total");
  await expect(total).toContainText("Skriv jeres løn eller en grundværdi");
  await expect(total).not.toContainText("tilføj et barn");
  await expect(page.getByTestId("block-pasning")).toContainText(`Hverken ${nameOf(a)} eller ${nameOf(b!)} har dagpleje.`);
});

test("church member without an income: the Skat block says so instead of 'no members'", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByText("2 voksne", { exact: true }).click();
  await page.getByLabel("Voksen 1: løn før skat om året").fill("480000");
  await page.getByLabel("Voksen 2 er medlem af folkekirken").check();
  await expect(page.getByTestId("block-skat")).toContainText("Kirkeskat er ikke med: voksen 2 har ingen indkomst skrevet.");
});

test("each breakdown row links to its evidence row below", async ({ page }) => {
  await openPair(page, "101", "147");
  await fillHousehold(page, { children: ["vuggestue"] });
  const link = page.getByTestId("breakdown").getByRole("link", { name: "Barn 1" });
  await expect(link).toHaveAttribute("href", "#row-barn1-pasning");
  await expect(page.locator("#row-barn1-pasning")).toHaveAttribute("data-line", "barn1-pasning");
});
