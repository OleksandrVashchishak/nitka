import type { PlanTable } from "@/lib/seating-plan";

import {
  buildHitTargets,
  clampPan,
  clampZoom,
  fitView,
  hitTest,
  screenToPlan,
  seatCentre,
  shortName,
  truncateText,
  wrapText,
} from "./plan-canvas-geometry";

// 1 символ = 1 одиниця ширини
const measure = (s: string) => s.length;

test("fitView вписує план і не збільшує понад 1:1", () => {
  expect(fitView({ width: 400, height: 400 }, { width: 800, height: 400 })).toEqual({ scale: 0.5, x: 0, y: 100 });
  expect(fitView({ width: 400, height: 400 }, { width: 200, height: 100 })).toEqual({ scale: 1, x: 100, y: 150 });
});

test("clampZoom тримає 0.4…4", () => {
  expect(clampZoom(0.1)).toBe(0.4);
  expect(clampZoom(9)).toBe(4);
});

test("clampPan: план можна відвести за край, поки видно 80px", () => {
  // план 200 у області 400, вписаний зі зсувом 100: від -220 (лишилось 80 зліва… справа) до 220
  expect(clampPan(0, 100, 200, 400)).toBe(0);
  expect(clampPan(-999, 100, 200, 400)).toBe(-220);
  expect(clampPan(999, 100, 200, 400)).toBe(220);
  // план 800 у області 400, вписаний з 0: від -720 до 320
  expect(clampPan(-999, 0, 800, 400)).toBe(-720);
  expect(clampPan(999, 0, 800, 400)).toBe(320);
  expect(clampPan(-120, 0, 800, 400)).toBe(-120);
});

test("truncateText обрізає з трикрапкою", () => {
  expect(truncateText("Оля", 10, measure)).toBe("Оля");
  expect(truncateText("Олександра", 5, measure)).toBe("Олек…");
});

test("wrapText переносить по словах і обрізає останній рядок", () => {
  expect(wrapText("Анна Коваль", 6, 2, measure)).toEqual(["Анна", "Коваль"]);
  expect(wrapText("Анна Марія Коваль", 6, 2, measure)).toEqual(["Анна", "Марія…"]);
  expect(wrapText("Ян Бо", 10, 2, measure)).toEqual(["Ян Бо"]);
});

const round = (over: Partial<PlanTable> = {}): PlanTable => ({
  id: "t1",
  kind: "round",
  label: "Стіл 1",
  x: 100,
  y: 100,
  rotation: 0,
  seats: [
    { id: "s0", guestKey: "anna" },
    { id: "s1", guestKey: null },
    { id: "s2", guestKey: null },
    { id: "s3", guestKey: null },
  ],
  ...over,
});

test("hitTest: місце в радіусі, інакше стіл, інакше нічого", () => {
  const targets = buildHitTargets([round()]);
  const seat = seatCentre(round(), 0);
  const i = hitTest(targets, seat.x + 3, seat.y - 3, 16);
  expect(targets[i]).toMatchObject({ kind: "seat", seatId: "s0", guestKey: "anna" });
  const table = targets.find((t) => t.kind === "table")!;
  expect(targets[hitTest(targets, table.x, table.y, 16)]).toMatchObject({ kind: "table", tableId: "t1" });
  expect(hitTest(targets, 0, 0, 16)).toBe(-1);
});

test("seatCentre повертається разом зі столом", () => {
  const straight = seatCentre(round({ kind: "long", seats: [{ id: "a", guestKey: null }, { id: "b", guestKey: null }] }), 0);
  const turned = seatCentre(
    round({ kind: "long", rotation: 180, seats: [{ id: "a", guestKey: null }, { id: "b", guestKey: null }] }),
    0,
  );
  const t = buildHitTargets([round({ kind: "long", seats: [{ id: "a", guestKey: null }, { id: "b", guestKey: null }] })]).find(
    (x) => x.kind === "table",
  )!;
  expect(turned.x).toBeCloseTo(2 * t.x - straight.x);
  expect(turned.y).toBeCloseTo(2 * t.y - straight.y);
});

test("screenToPlan — обернене до вписаного вигляду з зумом", () => {
  const fit = { scale: 0.5, x: 10, y: 20 };
  expect(screenToPlan(10 + 50, 20 + 100, fit, 1, 0, 0)).toEqual({ x: 100, y: 200 });
  expect(screenToPlan(10 + 100 - 30, 20, fit, 2, -30, 0)).toEqual({ x: 100, y: 0 });
});

test("shortName: прізвище — до ініціала, потім обрізання", () => {
  expect(shortName("Оля Кіз", 10, measure)).toBe("Оля Кіз");
  expect(shortName("Мандра Епштейн", 9, measure)).toBe("Мандра Е.");
  expect(shortName("Олександра Епштейн", 5, measure)).toBe("Олек…");
});
