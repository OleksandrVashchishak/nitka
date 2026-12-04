import { NO_PLAN_FILTERS, type PlanTable } from "@/lib/seating-plan";

import { activeFilterChips, sideLabels } from "./seating-plan-view-state";

const table: PlanTable = { id: "t1", kind: "round", label: "Стіл 1", x: 0, y: 0, seats: [] };
const sides = sideLabels("Оля Коваль", "");

test("підписи сторін — родовий відмінок імені або «нареченого»", () => {
  expect(sides).toEqual({ bride: "Гості Олі", groom: "Гості нареченого" });
});

test("без фільтрів чипів немає", () => {
  expect(activeFilterChips(NO_PLAN_FILTERS, [], [table], sides)).toEqual([]);
});

test("чип на кожен активний фільтр", () => {
  const chips = activeFilterChips(
    { seat: "unseated", group: "g1", side: "BRIDE", table: "t1" },
    [{ id: "g1", name: "Друзі" }],
    [table],
    sides,
  );
  expect(chips).toEqual([
    { filter: "seat", label: "Не посаджені" },
    { filter: "group", label: "Друзі", groupId: "g1" },
    { filter: "side", label: "Гості Олі" },
    { filter: "table", label: "Стіл 1" },
  ]);
});

test("президіум і дитячий стіл — без крапки групи", () => {
  expect(activeFilterChips({ ...NO_PLAN_FILTERS, group: "kids" }, [], [], sides)).toEqual([
    { filter: "group", label: "Дитячий стіл", groupId: undefined },
  ]);
});
