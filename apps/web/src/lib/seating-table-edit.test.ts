import { describe, expect, it } from "vitest";

import type { PlanTable } from "@/lib/seating-plan";
import {
  addDraftSeat,
  applyTableDraft,
  clearDraftSeats,
  mergeSeatChanges,
  previewNameSide,
  previewRadialDir,
  previewSeatPosition,
  previewStage,
  removeDraftSeat,
  rotateDraft,
  tableDraftOf,
  toggleDraftShape,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";

const table = (keys: (string | null)[], over: Partial<PlanTable> = {}): PlanTable => ({
  id: "t1",
  kind: "round",
  label: "Стіл 1",
  x: 48,
  y: 96,
  seats: keys.map((guestKey, i) => ({ id: `s${i}`, guestKey })),
  ...over,
});

const keysOf = (d: SeatTableDraft) => d.seats.map((s) => s.guestKey);

describe("чернетка столу", () => {
  it("форма, поворот, крісла, очистити", () => {
    const d = tableDraftOf(table(["a", null, "b", null]));
    expect(d.rotation).toBe(0);
    expect(toggleDraftShape(d).kind).toBe("long");
    expect(toggleDraftShape({ ...d, kind: "long" }).kind).toBe("round");
    expect(toggleDraftShape({ ...d, kind: "kids" }).shape).toBe("long");
    expect(toggleDraftShape({ ...d, kind: "presidium" })).toEqual({ ...d, kind: "presidium" });
    expect(rotateDraft(rotateDraft(d, 180), 270).rotation).toBe(90);
    expect(addDraftSeat(d).seats).toHaveLength(5);
    expect(keysOf(removeDraftSeat(d))).toEqual(["a", null, "b"]);
    const full = tableDraftOf(table(["a", "b"]));
    expect(removeDraftSeat(full)).toBe(full);
    expect(keysOf(clearDraftSeats(d))).toEqual([null, null, null, null]);
  });

  it("довгий стіл: «+» і «−» не перекидають гостей у інший ряд", () => {
    const side = (d: SeatTableDraft) =>
      d.seats.flatMap((s, i) => (s.guestKey ? [`${s.guestKey}:${previewNameSide(d.kind, i, d.seats.length, d.shape)}`] : []));
    const long = tableDraftOf(table(["a", "b", null, "c", "d", "e"], { kind: "long" }));
    expect(side(addDraftSeat(long))).toEqual(side(long));
    expect(side(addDraftSeat(addDraftSeat(long)))).toEqual(side(long));
    const gap = tableDraftOf(table(["a", "b", null, "c", null, "e"], { kind: "long" }));
    expect(side(removeDraftSeat(gap))).toEqual(side(gap));
    expect(removeDraftSeat(gap).seats).toHaveLength(5);
  });

  it("mergeSeatChanges: переносить лише змінені місця, гість не сидить двічі", () => {
    const prev = table(["a", null, null]);
    // у чернетці додали крісло й повернули стіл
    const draft = { ...addDraftSeat(tableDraftOf(prev)), rotation: 30 };
    // ззовні: «c» сів на s1, а «a» пересів на s2
    const next = table([null, "c", "a"]);
    const merged = mergeSeatChanges(draft, prev, next);
    expect(keysOf(merged)).toEqual([null, "c", "a", null]);
    expect(merged.rotation).toBe(30);
    expect(mergeSeatChanges(draft, prev, prev)).toBe(draft);
    expect(mergeSeatChanges(draft, prev, table(["a", null, null], { id: "t2" }))).toBe(draft);
  });

  it("applyTableDraft: позиція стола лишається", () => {
    const tables = [table(["a"]), table([], { id: "t2" })];
    const next = applyTableDraft(tables, { ...tableDraftOf(tables[0]), kind: "long", rotation: 90 });
    expect(next[0]).toMatchObject({ kind: "long", rotation: 90, x: 48, y: 96 });
    expect(next[1]).toBe(tables[1]);
  });
});

describe("прев’ю столу", () => {
  it("місця: круглий по колу, довгий у два ряди, президіум — один ряд", () => {
    expect(previewSeatPosition("round", 0, 4)).toEqual({ left: 50, top: 2 });
    const long = [0, 1, 2, 3].map((i) => previewSeatPosition("long", i, 4));
    expect(long.map((p) => p.top)).toEqual([0, 0, 100, 100]);
    expect(long.map((p) => p.left)).toEqual([10, 90, 10, 90]);
    expect(previewSeatPosition("presidium", 0, 1)).toEqual({ left: 50, top: 0 });
    expect(previewNameSide("long", 3, 4)).toBe("bottom");
    expect(previewNameSide("kids", 0, 4, "round")).toBe("radial");
    expect(previewRadialDir(1, 4, 0)).toBe("right");
    expect(previewRadialDir(0, 4, 90)).toBe("right");
  });

  it("сцена росте під місця і вписується в ширину", () => {
    expect(previewStage({ kind: "round", seats: table([null]).seats }, 0)).toMatchObject({ width: 220, grown: false, fit: 1 });
    const big = previewStage({ kind: "round", seats: table(Array(30).fill(null)).seats }, 200);
    expect(big.grown).toBe(true);
    expect(big.width).toBe(big.height);
    expect(big.fit).toBeCloseTo(200 / big.width);
  });
});
