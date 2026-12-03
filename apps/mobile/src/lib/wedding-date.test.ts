import type { Wedding } from "@/lib/dashboard-api";

import { knownWeddingDate, weddingDatePayload } from "./wedding-date";

describe("knownWeddingDate", () => {
  it("ignores the temporary date while the couple is undecided", () => {
    expect(knownWeddingDate({ date: "2027-12-03T00:00:00.000Z", dateUndecided: true })).toBeNull();
    expect(knownWeddingDate({ date: "2027-06-12T00:00:00.000Z", dateUndecided: false })).toBe("2027-06-12T00:00:00.000Z");
    expect(knownWeddingDate({ date: "2027-06-12T00:00:00.000Z" })).toBe("2027-06-12T00:00:00.000Z");
  });
});

describe("weddingDatePayload", () => {
  it("sets the date, clears the flag and keeps the rest", () => {
    const wedding = { id: "w", date: "2027-12-03", dateUndecided: true, city: "Львів", guests: 40, budget: 5, tasks: [] };
    const payload = weddingDatePayload(wedding as unknown as Wedding, "2027-06-12");
    expect(payload).toMatchObject({ date: "2027-06-12", dateUndecided: false, city: "Львів", guests: 40, budget: 5 });
    expect(payload).not.toHaveProperty("tasks");
  });
});
