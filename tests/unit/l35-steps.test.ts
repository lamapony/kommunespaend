import { describe, expect, it } from "vitest";
import { L35 } from "@/lib/constants";

// The 2027 box and /metode print L35.status and L35.steps as they stood on L35.checkedOn. These checks keep the record
// consistent with that date, so a reading that has taken place is never shown as still on the agenda.
const SCHEDULED = " (på dagsordenen)";

describe("L 35 record", () => {
  it("lists its steps in date order", () => {
    const dates = L35.steps.map((s) => s.date);
    expect(dates).toEqual([...dates].sort());
  });

  it("marks a step as on the agenda only when it is dated after the check", () => {
    for (const s of L35.steps) {
      if (s.label.endsWith(SCHEDULED)) expect(s.date > L35.checkedOn, `${s.label} ${s.date}`).toBe(true);
    }
  });

  it("has no unmarked step dated after the check (that would claim a future reading took place)", () => {
    for (const s of L35.steps) {
      if (s.date > L35.checkedOn) expect(s.label.endsWith(SCHEDULED), `${s.label} ${s.date}`).toBe(true);
    }
  });

});
