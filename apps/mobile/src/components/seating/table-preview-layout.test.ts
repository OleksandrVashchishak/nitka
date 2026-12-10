import type { SeatTableDraft } from "@/lib/seating-table-edit";

import { clampPreviewPan, hasSecondRow, nameSlots, nearestSeat, swapDraftSeats, unzoom, zoomPanAround } from "./table-preview-layout";

function longTable(count: number, rotation = 0): SeatTableDraft {
  return {
    id: "t1",
    kind: "long",
    label: "Стіл 3",
    rotation,
    seats: Array.from({ length: count }, (_, i) => ({ id: `s${i}`, guestKey: i % 3 === 0 ? null : `g${i}` })),
  } as SeatTableDraft;
}

describe("nameSlots", () => {
  it("тісні імена довгого столу чергуються у два ряди", () => {
    const slots = nameSlots(longTable(24), 540, 76);
    expect(hasSecondRow(slots)).toBe(true);
    expect(slots[0]?.row).toBe(0);
    expect(slots[1]?.row).toBe(1);
    expect(slots[2]?.row).toBe(0);
    expect(slots.every((s) => s.width <= 76)).toBe(true);
  });

  it("просторий стіл лишає один ряд", () => {
    expect(hasSecondRow(nameSlots(longTable(6), 280, 76))).toBe(false);
  });

  it("стіл, повернутий на 90°, без другого ряду", () => {
    expect(hasSecondRow(nameSlots(longTable(24, 90), 540, 76))).toBe(false);
  });
});

describe("swapDraftSeats", () => {
  it("на порожнє крісло — пересідає", () => {
    const next = swapDraftSeats(longTable(6), "s1", "s0");
    expect(next.seats[0]?.guestKey).toBe("g1");
    expect(next.seats[1]?.guestKey).toBeNull();
  });

  it("на зайняте — міняються місцями", () => {
    const next = swapDraftSeats(longTable(6), "s1", "s2");
    expect(next.seats[1]?.guestKey).toBe("g2");
    expect(next.seats[2]?.guestKey).toBe("g1");
  });

  it("на те саме крісло — без змін", () => {
    const draft = longTable(6);
    expect(swapDraftSeats(draft, "s1", "s1")).toBe(draft);
  });
});

describe("зум прев’ю", () => {
  it("точка під пальцями лишається на місці", () => {
    const t1 = zoomPanAround(80, 100, 0, 1, 2);
    expect(unzoom(80, 100, t1, 2)).toBeCloseTo(80);
  });

  it("зсув не виводить вміст за край", () => {
    expect(clampPreviewPan(500, 200, 2)).toBe(100);
    expect(clampPreviewPan(-500, 200, 2)).toBe(-100);
    expect(clampPreviewPan(30, 200, 1)).toBe(0);
  });

  it("найближче крісло в радіусі", () => {
    const pts = [{ x: 0, y: 0 }, { x: 40, y: 0 }];
    expect(nearestSeat(pts, 35, 2, 18)).toBe(1);
    expect(nearestSeat(pts, 20, 30, 18)).toBe(-1);
  });
});
