import type { WeddingTask } from "@/lib/dashboard-api";

import {
  assigneePatch,
  DONE_LINGER_MS,
  formatTaskDate,
  isTasksFirstState,
  nextLingerExpiry,
  overviewTasks,
  parseDoneLinger,
  pruneDoneLinger,
  removeTask,
  replaceTask,
  taskAssignee,
  taskDateTone,
  taskEditBody,
  taskEditForm,
} from "./overview-tasks";

const task = (id: string, patch: Partial<WeddingTask> = {}): WeddingTask => ({
  id,
  title: `Задача ${id}`,
  status: "TODO",
  dueDate: null,
  sortOrder: 0,
  isCustom: true,
  ...patch,
});

const NOW = Date.UTC(2026, 11, 1, 12);

describe("done linger", () => {
  it("keeps marks younger than a day", () => {
    expect(pruneDoneLinger({ a: NOW - 1000, b: NOW - DONE_LINGER_MS }, NOW)).toEqual({ a: NOW - 1000 });
  });

  it("parses stored JSON defensively", () => {
    expect(parseDoneLinger(JSON.stringify({ a: NOW }), NOW)).toEqual({ a: NOW });
    expect(parseDoneLinger("{oops", NOW)).toEqual({});
    expect(parseDoneLinger("[1]", NOW)).toEqual({});
    expect(parseDoneLinger(null, NOW)).toEqual({});
  });

  it("finds the soonest expiry", () => {
    expect(nextLingerExpiry({}, NOW)).toBeNull();
    expect(nextLingerExpiry({ a: NOW - 1000, b: NOW }, NOW)).toBe(DONE_LINGER_MS - 1000);
  });
});

describe("overviewTasks", () => {
  it("hides settled done tasks, keeps fresh ones, sorts by due date, takes 7", () => {
    const tasks = [
      task("late", { dueDate: "2027-03-01T00:00:00.000Z" }),
      task("done-old", { status: "DONE", dueDate: "2026-01-01T00:00:00.000Z" }),
      task("done-fresh", { status: "DONE", dueDate: "2026-11-01T00:00:00.000Z" }),
      task("nodue"),
      task("soon", { dueDate: "2026-12-05T00:00:00.000Z" }),
    ];
    const result = overviewTasks(tasks, { "done-fresh": NOW - 1000 }, NOW);
    expect(result.map((item) => item.task.id)).toEqual(["done-fresh", "soon", "late", "nodue"]);
    expect(result[0]).toMatchObject({ done: true, due: "2026-11-01" });

    const many = Array.from({ length: 10 }, (_, i) => task(String(i)));
    expect(overviewTasks(many, {}, NOW)).toHaveLength(7);
  });
});

describe("dates", () => {
  const now = new Date(NOW);
  it("formats and tones like the web", () => {
    expect(formatTaskDate("2026-12-08")).toBe("08.12.2026");
    expect(taskDateTone("2026-11-29", false, now)).toBe("overdue");
    expect(taskDateTone("2026-12-10", false, now)).toBe("soon");
    expect(taskDateTone("2027-01-15", false, now)).toBe("normal");
    expect(taskDateTone("2026-11-29", true, now)).toBe("normal");
    expect(taskDateTone(null, false, now)).toBe("normal");
    // Завдання: «скоро» — 30 днів
    expect(taskDateTone("2026-12-20", false, now, 30)).toBe("soon");
  });
});

describe("assignee", () => {
  it("normalizes unknown values to none", () => {
    expect(taskAssignee({ assignee: "both" })).toBe("both");
    expect(taskAssignee({ assignee: null })).toBe("none");
  });

  it("skips no-op changes and resets the custom name", () => {
    expect(assigneePatch({ assignee: "owner" }, "owner")).toBeNull();
    expect(assigneePatch({ assignee: "owner" }, "partner")).toEqual({ assignee: "partner", assigneeName: null });
    expect(assigneePatch({ assignee: "other", assigneeName: "Мама" }, "other")).toBeNull();
    expect(assigneePatch({ assignee: "other", assigneeName: "Мама" }, "other", "Тато")).toEqual({
      assignee: "other",
      assigneeName: "Тато",
    });
    expect(assigneePatch({ assignee: null }, "none")).toEqual({ assignee: "none", assigneeName: null });
  });
});

describe("edit form", () => {
  it("fills from the task and builds the PATCH body", () => {
    const custom = task("c", { dueDate: "2026-12-08T00:00:00.000Z", assignee: "other", assigneeName: " Мама " });
    expect(taskEditForm(custom)).toEqual({ title: "Задача c", due: "2026-12-08", who: "other", otherName: "Мама", category: "other" });
    expect(taskEditBody(custom, { title: " Нова ", due: "", who: "other", otherName: " ", category: "" })).toEqual({
      title: "Нова",
      dueDate: null,
      assignee: "other",
      assigneeName: null,
    });
    expect(taskEditBody({ isCustom: false }, { title: "x", due: "2026-12-09", who: "both", otherName: "Мама", category: "" })).toEqual({
      dueDate: "2026-12-09",
      assignee: "both",
      assigneeName: null,
    });
  });
});

describe("tasks panel", () => {
  it("offers smart planning only before anything started", () => {
    expect(isTasksFirstState({ smartPlanningStarted: false, done: 0, hasGuests: false, hasSpend: false })).toBe(true);
    expect(isTasksFirstState({ smartPlanningStarted: true, done: 0, hasGuests: false, hasSpend: false })).toBe(false);
    expect(isTasksFirstState({ smartPlanningStarted: false, done: 1, hasGuests: false, hasSpend: false })).toBe(false);
    expect(isTasksFirstState({ smartPlanningStarted: false, done: 0, hasGuests: true, hasSpend: false })).toBe(false);
  });

  it("replaces and removes tasks in the wedding", () => {
    const wedding = { tasks: [task("a"), task("b")] };
    expect(replaceTask(wedding, task("a", { status: "DONE" })).tasks[0].status).toBe("DONE");
    expect(removeTask(wedding, "a").tasks.map((t) => t.id)).toEqual(["b"]);
  });
});
