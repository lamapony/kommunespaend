import { describe, expect, it, vi } from "vitest";
import { COMPARATOR_ATTR, DEFAULT_PAIR, PAIR_PENDING_ID, PAIR_PENDING_MAX_MS, pairPendingScript } from "@/lib/url-state";

/** Runs the inline script against a minimal document; returns the style it added, if any. */
function run(search: string) {
  const added: { id: string; textContent: string; remove: () => void }[] = [];
  const timers: [() => void, number][] = [];
  const document = {
    createElement: () => ({ id: "", textContent: "", remove: vi.fn() }),
    head: { appendChild: (el: (typeof added)[number]) => added.push(el) },
  };
  const setTimeout = (fn: () => void, ms: number) => timers.push([fn, ms]);
  new Function("location", "document", "setTimeout", pairPendingScript())({ search }, document, setTimeout);
  return { style: added[0], timers };
}

describe("pairPendingScript", () => {
  it("hides the comparator when the link names another pair than the static HTML", () => {
    const { style, timers } = run("?a=461&b=751");
    expect(style.id).toBe(PAIR_PENDING_ID);
    expect(style.textContent).toBe(`[${COMPARATOR_ATTR}]{visibility:hidden}`);
    // Never hidden for good: shown again after the cap even if the app script never runs.
    expect(timers.map(([, ms]) => ms)).toEqual([PAIR_PENDING_MAX_MS]);
    timers[0][0]();
    expect(style.remove).toHaveBeenCalled();
  });

  it("hides it when only one side differs, or the default pair is swapped", () => {
    expect(run("?a=461").style).toBeDefined();
    expect(run(`?a=${DEFAULT_PAIR.a}&b=751`).style).toBeDefined();
    expect(run(`?a=${DEFAULT_PAIR.b}&b=${DEFAULT_PAIR.a}`).style).toBeDefined();
  });

  it("leaves it alone when the static HTML already shows what the link asks for", () => {
    expect(run("").style).toBeUndefined();
    expect(run(`?a=${DEFAULT_PAIR.a}&b=${DEFAULT_PAIR.b}`).style).toBeUndefined();
    expect(run(`?a=${DEFAULT_PAIR.a}`).style).toBeUndefined();
    expect(run("?utm_source=x").style).toBeUndefined();
  });
});
