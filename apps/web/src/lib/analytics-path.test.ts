import { describe, expect, it } from "vitest";

import { analyticsPath, isAnalyticsExcluded } from "./analytics-path";

describe("analyticsPath", () => {
  it("вирізає токени з посилань-запрошень", () => {
    expect(analyticsPath("/partner-invite/abc123")).toBe("/partner-invite/:id");
    expect(analyticsPath("/day-plan/invite/tok")).toBe("/day-plan/invite/:id");
    expect(analyticsPath("/day-plan/shared/tok/x")).toBe("/day-plan/shared/:id/x");
    expect(analyticsPath("/inspiration/board-1")).toBe("/inspiration/:id");
  });

  it("прибирає query і hash", () => {
    expect(analyticsPath("/reset-password?token=secret")).toBe("/reset-password");
    expect(analyticsPath("/login#x")).toBe("/login");
    expect(analyticsPath("?a=1")).toBe("/");
  });

  it("звичайні сторінки лишає як є", () => {
    expect(analyticsPath("/w/olena-taras")).toBe("/w/olena-taras");
    expect(analyticsPath("/")).toBe("/");
  });
});

describe("isAnalyticsExcluded", () => {
  it("адмінка", () => {
    expect(isAnalyticsExcluded("/admin")).toBe(true);
    expect(isAnalyticsExcluded("/admin/users/1")).toBe(true);
    expect(isAnalyticsExcluded("/administrator")).toBe(false);
    expect(isAnalyticsExcluded("/dashboard")).toBe(false);
  });
});
