import type { WeddingTask } from "@/lib/dashboard-api";
import { buildPlan } from "@/lib/smart-planning";

import {
  blockState,
  existingTemplateIds,
  findOpenStarterTask,
  formatDue,
  isBlockOpen,
  planTaskBodies,
  toggleBlock,
  toggleIn,
  weddingDateIso,
} from "./smart-plan";

function task(patch: Partial<WeddingTask>): WeddingTask {
  return { id: "t", title: "Задача", status: "TODO", dueDate: null, sortOrder: 0, isCustom: false, ...patch };
}

describe("smart-plan", () => {
  it("toggles one id and whole blocks", () => {
    expect([...toggleIn(new Set(["a"]), "b")]).toEqual(["a", "b"]);
    expect([...toggleIn(new Set(["a"]), "a")]).toEqual([]);
    expect([...toggleBlock(new Set(["a"]), ["a", "b"])].sort()).toEqual(["a", "b"]);
    expect([...toggleBlock(new Set(["a", "b", "c"]), ["a", "b"])]).toEqual(["c"]);
  });

  it("reports block state and default open blocks", () => {
    expect(blockState(new Set(["a"]), ["a", "b"])).toEqual({ allOn: false, someOn: true });
    expect(blockState(new Set(["a", "b"]), ["a", "b"])).toEqual({ allOn: true, someOn: false });
    expect(blockState(new Set(), ["a"])).toEqual({ allOn: false, someOn: false });
    expect(isBlockOpen({}, "x", 2)).toBe(true);
    expect(isBlockOpen({}, "x", 3)).toBe(false);
    expect(isBlockOpen({ x: false }, "x", 0)).toBe(false);
  });

  it("formats dates", () => {
    expect(formatDue("2027-04-09")).toBe("09.04.2027");
    expect(weddingDateIso("2027-05-01T00:00:00.000Z")).toBe("2027-05-01");
    expect(weddingDateIso(null)).toBeNull();
  });

  it("collects template ids of existing tasks", () => {
    expect([...existingTemplateIds([{ templateId: "dj" }, { templateId: null }, {}])]).toEqual(["dj"]);
  });

  it("builds request bodies like the web", () => {
    const plan = buildPlan({
      flags: new Set(),
      doneIds: new Set(),
      deletedIds: new Set(),
      existingTemplateIds: new Set(),
      weddingDate: null,
      today: "2026-12-02",
    });
    const [first] = planTaskBodies(plan);
    expect(first).toEqual({ templateId: "pick_date", title: "Обрати дату весілля", categorySlug: "basics@other", isUrgent: false });
    const dated = planTaskBodies(
      buildPlan({
        flags: new Set(),
        doneIds: new Set(),
        deletedIds: new Set(),
        existingTemplateIds: new Set(),
        weddingDate: "2027-05-01",
        today: "2026-12-02",
      }),
    );
    expect(dated[0]).toMatchObject({ dueDate: "2026-12-09", isUrgent: true });
  });

  it("finds the open starter task", () => {
    const starter = task({ id: "s", categorySlug: "starter-plan@other" });
    expect(findOpenStarterTask([task({ id: "x" }), starter])?.id).toBe("s");
    expect(findOpenStarterTask([{ ...starter, status: "DONE" }])).toBeNull();
    expect(findOpenStarterTask([task({ title: "Побудувати список завдань", isCustom: true })])).toBeNull();
  });
});
