import { describe, expect, it } from "vitest";

import { categoryLabel } from "@/lib/budget-api";
import { PLAN_CATEGORY_OPTIONS, planCategoryOf, planCategoryToSlug } from "@/lib/plan-categories";

describe("plan categories", () => {
  it("lists task categories with «Підрядники» and «Інше» last", () => {
    const labels = PLAN_CATEGORY_OPTIONS.map((option) => option.label);
    expect(labels).toContain("Підрядники");
    expect(labels).not.toContain("Команда");
    expect(PLAN_CATEGORY_OPTIONS.at(-1)).toEqual({ value: "other", label: "Інше" });
  });

  it("reads old cabinet slugs as the nearest task category", () => {
    expect(["venue", "attire", "print", "offsite@banquet", "ceremony@other"].map((slug) => planCategoryOf(slug))).toEqual([
      "team",
      "looks",
      "guests",
      "banquet",
      "ceremony",
    ]);
  });

  it("writes `<plan>@<cabinet>` slugs the export can name", () => {
    expect(planCategoryToSlug("team")).toBe("team@vendors");
    expect(planCategoryToSlug("other")).toBe("other");
    expect(categoryLabel("team@vendors")).toBe("Підрядники");
    expect(categoryLabel("none")).toBe("");
  });
});
