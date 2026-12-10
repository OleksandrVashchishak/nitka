import {
  completePrompt,
  daysBetween,
  dismissPrompt,
  initialPromptState,
  parsePromptState,
  promptForToday,
  quickFeedbackMessage,
  readyPromptState,
  recordVisit,
  type FeedbackPromptState,
} from "@/lib/feedback-prompt";

const used = (patch: Partial<FeedbackPromptState> = {}): FeedbackPromptState => ({
  ...initialPromptState("2026-01-01"),
  activeDays: 8,
  ...patch,
});

describe("feedback prompt", () => {
  it("counts distinct days only", () => {
    let state = initialPromptState("2026-01-01");
    state = recordVisit(state, "2026-01-01");
    state = recordVisit(state, "2026-01-02");
    state = recordVisit(state, "2026-01-02");
    expect(state.activeDays).toBe(2);
  });

  it("waits for 30 days and 8 active days", () => {
    expect(promptForToday(used(), "2026-01-30").visible).toBe(false);
    expect(promptForToday(used({ activeDays: 7 }), "2026-02-15").visible).toBe(false);
    const shown = promptForToday(used(), "2026-01-31");
    expect(shown.visible).toBe(true);
    expect(shown.state).toMatchObject({ asks: 1, lastAsk: "2026-01-31" });
  });

  it("keeps the card for the rest of the day, unless dismissed", () => {
    const { state } = promptForToday(used(), "2026-02-01");
    const again = promptForToday(state, "2026-02-01");
    expect(again).toEqual({ visible: true, state });
    expect(promptForToday(dismissPrompt(state, "2026-02-01"), "2026-02-01").visible).toBe(false);
  });

  it("asks again after 30 days, at most 3 times", () => {
    let state = used();
    const days = ["2026-02-01", "2026-03-03", "2026-04-02", "2026-05-02"];
    const seen = days.map((day) => {
      const result = promptForToday(state, day);
      state = result.state;
      return result.visible;
    });
    expect(seen).toEqual([true, true, true, false]);
    expect(promptForToday(used({ asks: 1, lastAsk: "2026-02-01" }), "2026-02-20").visible).toBe(false);
  });

  it("never asks after an answer", () => {
    expect(promptForToday(completePrompt(used()), "2026-03-01").visible).toBe(false);
  });

  it("starts over when the stored state is broken", () => {
    expect(parsePromptState("{oops", "2026-01-05")).toEqual(initialPromptState("2026-01-05"));
    expect(parsePromptState(JSON.stringify({ a: 1 }), "2026-01-05").firstVisit).toBe("2026-01-05");
    const saved = used({ asks: 2 });
    expect(parsePromptState(JSON.stringify(saved), "2026-01-05")).toEqual(saved);
  });

  it("test switch makes the card show today", () => {
    const ready = readyPromptState("2026-03-10");
    expect(ready).toMatchObject({ firstVisit: "2026-02-08", activeDays: 8, asks: 0, done: false });
    expect(promptForToday(ready, "2026-03-10").visible).toBe(true);
  });

  it("counts days across months", () => {
    expect(daysBetween("2026-01-31", "2026-03-02")).toBe(30);
  });

  it("builds the message", () => {
    expect(quickFeedbackMessage(8)).toBe("Швидкий відгук з апки\n\nОцінка продукту: 8/10");
    expect(quickFeedbackMessage(8, "  Більше шаблонів ")).toBe(
      "Швидкий відгук з апки\n\nОцінка продукту: 8/10\n\nБільше шаблонів",
    );
  });
});
