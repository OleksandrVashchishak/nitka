import {
  canSaveEvent,
  dropIndex,
  emptyEventForm,
  eventEndTime,
  formFromEvent,
  removeEvent,
  saveEvent,
  spacingBefore,
} from "./day-plan";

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

  it("нова подія починається після кінця найпізнішої", () => {
    expect(emptyEventForm().time).toBe("08:00");
    expect(emptyEventForm(events).time).toBe("17:00");
    expect(emptyEventForm([{ id: "x", title: "Банкет", time: "22:00", durationMin: 180 }]).time).toBe("01:00");
  });

  it("рахує час кінця", () => {
    expect(eventEndTime({ id: "x", title: "Фото", time: "13:00", durationMin: 90 })).toBe("14:30");
  });

  it("бачить накладку і перерву, дрібні паузи пропускає", () => {
    const list = [
      { id: "a", title: "Зачіска", time: "09:00", durationMin: 90 },
      { id: "b", title: "Макіяж", time: "10:00", durationMin: 60 },
      { id: "c", title: "Одягання", time: "11:10", durationMin: 30 },
      { id: "d", title: "Фото", time: "13:00", durationMin: 60 },
    ];
    expect(spacingBefore(list, 0)).toBeNull();
    expect(spacingBefore(list, 1)).toEqual({ kind: "overlap", minutes: 30 });
    expect(spacingBefore(list, 2)).toBeNull();
    expect(spacingBefore(list, 3)).toEqual({ kind: "gap", minutes: 80 });
  });
});
