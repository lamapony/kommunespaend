// The 2027 box is read long after the last check (static site, deployed on merge). A sentence such as
// "2. behandling er sat på dagsordenen 24. november" turns false the day after; every status sentence must be
// dated to the check instead, and say "endnu ikke vedtaget" only while the bill is not adopted.
import { describe, expect, it } from "vitest";
import { L35 } from "@/lib/constants";
import { agendaSentence as agendaRaw, scheduledReadings, statusSentence as statusRaw } from "@/lib/l35";

// Sentences use no-break spaces after "2." and "24."; compare with plain spaces, and check they are there.
const sp = (s: string | null) => s && s.replace(/\u00a0/g, " ");
const agendaSentence = (...a: Parameters<typeof agendaRaw>) => sp(agendaRaw(...a));
const statusSentence = (...a: Parameters<typeof statusRaw>) => sp(statusRaw(...a));

const steps = [
  { date: "2026-10-07", label: "Fremsat" },
  { date: "2026-12-03", label: "3. behandling (på dagsordenen)" },
  { date: "2026-11-24", label: "2. behandling (på dagsordenen)" },
];

describe("L 35 sentences", () => {
  it("lists only the readings that were on the agenda, in date order, without the marker", () => {
    expect(scheduledReadings(steps)).toEqual([
      { date: "2026-11-24", label: "2. behandling" },
      { date: "2026-12-03", label: "3. behandling" },
    ]);
  });

  it("dates the agenda to the check (past tense), so it stays true after the readings", () => {
    expect(agendaSentence(steps)).toBe("2. behandling var da sat på dagsordenen 24. november 2026 og 3. behandling 3. december 2026.");
    expect(agendaSentence([{ date: "2026-11-24", label: "2. behandling (på dagsordenen)" }])).toBe(
      "2. behandling var da sat på dagsordenen 24. november 2026.",
    );
    expect(agendaSentence([{ date: "2026-10-07", label: "Fremsat" }])).toBeNull();
  });

  it("names the day of the check, and says 'endnu ikke vedtaget' only while not adopted", () => {
    expect(statusSentence({ status: "Betænkning afgivet", adopted: false, checkedOn: "2026-11-23" })).toBe(
      "Status 23. november 2026: betænkning afgivet, altså endnu ikke vedtaget.",
    );
    expect(statusSentence({ status: "Vedtaget", adopted: true, checkedOn: "2026-12-04" })).toBe("Status 4. december 2026: vedtaget.");
  });

  it("keeps an ordinal next to its word at a line break", () => {
    expect(agendaRaw(steps)).toContain("2.\u00a0behandling var da sat på dagsordenen 24.\u00a0november");
    expect(statusRaw()).toMatch(/^Status \d{1,2}\.\u00a0/);
  });

  it("the shipped constant: never present tense about the agenda, and adopted agrees with the status", () => {
    const text = `${statusSentence()} ${agendaSentence() ?? ""}`;
    expect(text).not.toMatch(/\ber sat på dagsordenen\b/);
    expect(text).toContain("Status ");
    expect(L35.adopted).toBe(/vedtaget/i.test(L35.status) && !/ikke vedtaget|forkastet/i.test(L35.status));
  });
});
