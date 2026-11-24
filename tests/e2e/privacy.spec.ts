import { expect, test } from "@playwright/test";
import { fillHousehold, openPair } from "./helpers";

const PAY = "512345";
const PAY2 = "398765";
const LAND = "1987654";

test("nothing the user types leaves the page: no non-local request, no URL, no storage, no cookie", async ({ page, context }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ""}`));

  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: [PAY, PAY2], church: [true, true], children: ["vuggestue", "sfo"], land: LAND });
  await expect(page.getByTestId("total")).toContainText("billigere om året");
  await page.getByRole("button", { name: "Byt om" }).click();
  await page.goto("/kommune/aarhus");
  await page.goto("/metode");

  for (const r of requests) {
    expect(r, "only same-origin requests").toMatch(/^[A-Z]+ http:\/\/localhost:\d+\//);
    for (const secret of [PAY, PAY2, LAND, "512.345", "1.987.654"]) expect(r).not.toContain(secret);
  }
  expect(page.url()).not.toContain(PAY);
  expect((await context.cookies()).length).toBe(0);
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  expect(storage).toBe("{}{}");
});

test("the URL carries only the two kommune codes", async ({ page }) => {
  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: [PAY], church: [true], land: LAND });
  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(page).toHaveURL(/\/\?a=147&b=101$/);
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue("Frederiksberg");
  await expect(page.getByLabel("Voksen 1: løn før skat om året")).toHaveValue("");
  await expect(page.getByLabel(/Grundværdi/)).toHaveValue("");
});

test("CSP is 'self' only and no request goes to a third-party origin on any page type", async ({ page }) => {
  const foreign: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost:") && !r.url().startsWith("data:")) foreign.push(r.url());
  });
  const res = await page.goto("/");
  const csp = res!.headers()["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).not.toMatch(/https?:\/\//);
  await page.goto("/kommune/koebenhavn");
  await page.goto("/metode");
  await page.goto("/findes-ikke");
  expect(foreign).toEqual([]);
});

test("every page type tells the browser to stay on https for a year, this host only", async ({ page }) => {
  for (const path of ["/", "/kommune/koebenhavn", "/metode", "/findes-ikke"]) {
    const res = await page.goto(path);
    const hsts = res!.headers()["strict-transport-security"];
    expect(hsts, path).toBe("max-age=31536000");
  }
});
