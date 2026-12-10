import type { PlanTable } from "@/lib/seating-plan";

import { keepPlanInBounds, moveTableFree } from "./plan-canvas-geometry";

const round = (id: string, x: number, y: number): PlanTable => ({
  id,
  kind: "kids",
  label: id,
  x,
  y,
  seats: [1, 2, 3, 4].map((n) => ({ id: `${id}-${n}`, guestKey: null })),
});

test("стіл на краю плану — весь план зсувається, щоб крісла не обрізались", () => {
  const next = keepPlanInBounds([round("a", 0, 200), round("b", 300, 200)]);
  const [a, b] = next;
  expect(a && a.x).toBeGreaterThan(0);
  // відстань між столами не міняється
  expect(b && a ? b.x - a.x : 0).toBe(300);
  expect(a?.y).toBe(200);
});

test("план далеко від краю лишається тим самим масивом", () => {
  const tables = [round("a", 200, 200)];
  expect(keepPlanInBounds(tables)).toBe(tables);
});

test("стіл можна тягнути лівіше нуля", () => {
  expect(moveTableFree([round("a", 40, 40)], "a", -100, 40)[0]?.x).toBeLessThan(0);
});
