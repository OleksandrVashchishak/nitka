import type { DashboardInsights } from "@/lib/dashboard-api";

import {
  coupleNames,
  daysUntil,
  formatMoneyUsd,
  guestPhrase,
  postWeddingHeadline,
  postWeddingStats,
  vendorPhrase,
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
