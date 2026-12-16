import type { DashboardInsights, VendorPipeline, Wedding } from "@/lib/dashboard-api";

import {
  coupleNames,
  dayPlanEventsLabel,
  dayPlanSummary,
  daysLabel,
  daysLead,
  daysUntil,
  formatMoneyUsd,
  formatMoneyUsdUk,
  moreDayPlanEventsLabel,
  guestPhrase,
  guestSummary,
  overviewSpend,
  postWeddingHeadline,
  postWeddingStats,
  readiness,
  showPartnerInvite,
  showReadiness,
  vendorPhrase,
  vendorPlanProgress,
} from "./overview";

const insights = (patch: Partial<DashboardInsights> = {}): DashboardInsights => ({
  city: "Львів",
  plan: { done: 0, total: 0, progress: 0, inProgress: 0 },
  rsvp: { total: 90, yes: 80, no: 5, maybe: 0, pending: 5 },
  budget: { total: 0, perGuest: 0, estimated: 41000, actual: 82000, paid: 0, remaining: 0 },
  pipeline: { total: 3, counts: { SAVED: 0, CONTACTED: 0, MET: 0, COMPARED: 0, CHOSEN: 3 } },
  ...patch,
});

describe("daysUntil", () => {
  const now = new Date(2026, 11, 1, 18, 30);
  it("counts calendar days", () => {
    expect(daysUntil("2026-12-01", now)).toBe(0);
    expect(daysUntil("2026-12-11", now)).toBe(10);
    expect(daysUntil("2026-09-20", now)).toBeLessThan(0);
  });
});

describe("coupleNames", () => {
  it("prefers wedding names and falls back to the user name", () => {
    expect(coupleNames({ partnerOneName: "Марія Іваненко", partnerTwoName: "Андрій" }, "x")).toEqual({
      partnerOneFirst: "Марія",
      partnerTwoFirst: "Андрій",
    });
    expect(coupleNames({ partnerOneName: "", partnerTwoName: "" }, "Оля і Петро")).toEqual({
      partnerOneFirst: "Оля",
      partnerTwoFirst: "Петро",
    });
  });
});

describe("post-wedding texts", () => {
  it("declines guests and vendors", () => {
    expect(guestPhrase(1)).toBe("1 гість відсвяткував з вами ваш день");
    expect(guestPhrase(3)).toBe("3 гості відсвяткували з вами ваш день");
    expect(guestPhrase(12)).toBe("12 гостей відсвяткували з вами ваш день");
    expect(guestPhrase(80)).toBe("80 гостей відсвяткували з вами ваш день");
    expect(vendorPhrase(0)).toBe("0 підрядників зробили цей день можливим");
    expect(vendorPhrase(21)).toBe("21 підрядник зробив цей день можливим");
    expect(vendorPhrase(4)).toBe("4 підрядники зробили цей день можливим");
  });

  it("formats money and headline like the web", () => {
    expect(formatMoneyUsd(0)).toBe("$0");
    expect(formatMoneyUsd(4_100_000)).toBe("$100,000");
    expect(postWeddingHeadline("Марія", "Андрій")).toBe("Марія та Андрій, вітаємо Вас з одруженням!");
    expect(postWeddingHeadline("", " ")).toBe("Вітаємо Вас з одруженням!");
  });
});

describe("postWeddingStats", () => {
  it("uses budget items, then insights", () => {
    expect(
      postWeddingStats({
        wedding: { guests: 120 },
        insights: insights(),
        pipeline: { manual: [], plan: [] },
        budgetItems: [
          { actual: 100, estimated: 300 },
          { actual: 500, estimated: 200 },
        ],
      }),
    ).toEqual({ guests: 80, vendors: 0, spend: 800 });
    expect(postWeddingStats({ wedding: { guests: 120 }, insights: insights(), pipeline: null, budgetItems: [] })).toEqual({
      guests: 80,
      vendors: 3,
      spend: 82000,
    });
  });

  it("falls back to the wedding guest count", () => {
    expect(postWeddingStats({ wedding: { guests: 120 }, insights: null, pipeline: null, budgetItems: null })).toEqual({
      guests: 120,
      vendors: 0,
      spend: 0,
    });
  });
});

describe("pre-wedding texts", () => {
  it("labels days and unplanned moments like the web", () => {
    expect(daysLabel(150)).toBe("150 днів");
    expect(daysLabel(1)).toBe("1 день");
    expect(daysLabel(22)).toBe("22 дні");
    expect(daysLabel(0)).toBe("сьогодні");
    expect(daysLabel(-3)).toBe("вже відбулось");
    expect(daysLead(150)).toBe("одружуєтесь через ");
    expect(daysLead(0)).toBe("одружуєтесь ");
  });

  it("formats money with uk-UA grouping", () => {
    expect(formatMoneyUsdUk(0)).toBe("$0");
    expect(formatMoneyUsdUk(41_000).replace(/\s/g, " ")).toBe("$1 000");
  });
});

describe("pre-wedding stats", () => {
  it("counts filled vendor plan categories", () => {
    const manual = [{ category: "photo" }, { category: "music" }, { category: "photo" }] as VendorPipeline["manual"];
    expect(vendorPlanProgress({ manual, plan: ["venue", "photo", "music"] })).toEqual({ filled: 2, total: 3 });
    expect(vendorPlanProgress({ manual, plan: [] })).toEqual({ filled: 0, total: 0 });
    expect(vendorPlanProgress(null)).toEqual({ filled: 0, total: 0 });
  });

  it("takes spend from budget items, then insights", () => {
    expect(overviewSpend([{ actual: 100, estimated: 300 }], insights())).toBe(300);
    expect(overviewSpend([], insights())).toBe(82000);
    expect(overviewSpend(null, null)).toBe(0);
  });

  it("sums guests like the web", () => {
    expect(guestSummary(insights(), 60)).toEqual({ inList: 90, count: 90, yes: 80, no: 5, waiting: 5, answered: 85 });
    expect(guestSummary(null, 60)).toEqual({ inList: 0, count: 60, yes: 0, no: 0, waiting: 0, answered: 0 });
  });
});

describe("readiness", () => {
  it("counts done tasks and rounds the percent", () => {
    expect(readiness([{ status: "DONE" }, { status: "TODO" }, { status: "IN_PROGRESS" }])).toEqual({
      done: 1,
      total: 3,
      remaining: 2,
      progress: 33,
    });
    expect(readiness([])).toEqual({ done: 0, total: 0, remaining: 0, progress: 0 });
  });

  it("is hidden while only starter tasks exist", () => {
    expect(showReadiness([{ categorySlug: "starter-plan" }, { categorySlug: "starter-guests" }], false)).toBe(false);
    expect(showReadiness([{ categorySlug: "starter-plan" }], true)).toBe(true);
    expect(showReadiness([{ categorySlug: null }], false)).toBe(true);
  });
});

describe("showPartnerInvite", () => {
  const partner: NonNullable<Wedding["members"]>[number] = {
    id: "m",
    role: "PARTNER",
    user: { id: "u", name: "Тарас", email: "taras@example.com" },
  };
  it("shows only to the owner without a partner", () => {
    expect(showPartnerInvite({ myRole: "OWNER", members: [] }, false)).toBe(true);
    expect(showPartnerInvite({ members: undefined }, false)).toBe(true);
    expect(showPartnerInvite({ myRole: "OWNER", members: [partner] }, false)).toBe(false);
    expect(showPartnerInvite({ myRole: "PARTNER", members: [] }, false)).toBe(false);
    expect(showPartnerInvite({ myRole: "OWNER", members: [] }, true)).toBe(false);
  });
});

describe("dayPlanSummary", () => {
  const event = (i: number) => ({ id: `e${i}`, title: `Подія ${i}`, time: `1${i}:00`, durationMin: 30 });
  it("previews 4 events and counts the rest, without a made-up target", () => {
    const summary = dayPlanSummary([1, 2, 3, 4, 5].map(event));
    expect(summary.preview).toHaveLength(4);
    expect(summary).toMatchObject({ planned: 5, hidden: 1 });
    expect(dayPlanSummary([1, 2, 3, 4].map(event))).toMatchObject({ planned: 4, hidden: 0 });
  });

  it("labels the event count", () => {
    expect(dayPlanEventsLabel(4)).toBe("4 події");
    expect(dayPlanEventsLabel(5)).toBe("5 подій");
    expect(dayPlanEventsLabel(1)).toBe("1 подія");
    expect(moreDayPlanEventsLabel(3)).toBe("Ще 3 події в плані");
  });
});
