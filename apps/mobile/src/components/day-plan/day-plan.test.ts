import { canSaveEvent, dropIndex, emptyEventForm, formFromEvent, removeEvent, saveEvent } from "./day-plan";

const events = [
  { id: "a", title: "Зачіска", time: "09:00", durationMin: 60 },
  { id: "b", title: "Церемонія", time: "16:00", durationMin: 60 },
];

describe("day plan", () => {
  it("додає подію й сортує за часом, обрізаючи пробіли", () => {
    const next = saveEvent(events, { ...emptyEventForm(), title: "  Сніданок " }, "c");
    expect(next.map((e) => e.id)).toEqual(["c", "a", "b"]);
    expect(next[0].title).toBe("Сніданок");
  });

  it("редагує наявну подію без дубля", () => {
    const next = saveEvent(events, { ...formFromEvent(events[0]), time: "18:00" });
    expect(next.map((e) => e.id)).toEqual(["b", "a"]);
  });

  it("видаляє подію", () => {
    expect(removeEvent(events, "a")).toEqual([events[1]]);
  });

  it("не зберігає без назви", () => {
    expect(canSaveEvent({ ...emptyEventForm(), title: "   " })).toBe(false);
  });

  it("рахує місце перетягування в межах списку", () => {
    expect(dropIndex(1, 30, 72, 5)).toBe(1);
    expect(dropIndex(1, 80, 72, 5)).toBe(2);
    expect(dropIndex(1, -500, 72, 5)).toBe(0);
    expect(dropIndex(1, 900, 72, 5)).toBe(4);
  });
});
