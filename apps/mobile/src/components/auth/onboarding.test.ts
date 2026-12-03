import type { OnboardingDraft } from "@/lib/onboarding-draft";
import { parseOnboardingDraft } from "@/lib/onboarding-store";

import {
  fallbackWeddingDate,
  formatUkDate,
  fromIsoDate,
  isIsoDate,
  looksLikeEmail,
  normalizeWeddingDate,
  resumeScreen,
  toIsoDate,
  validateBasics,
  validateDetails,
  visualStep,
  weddingPayload,
  type OnboardingAnswers,
} from "./onboarding";

const draft = (patch: Partial<OnboardingDraft>): OnboardingDraft => ({
  planningStage: "PLANNING_WITH_VENUE",
  firstName: "",
  partnerFirstName: "",
  date: "",
  dateUndecided: false,
  city: "",
  cityUndecided: false,
  guestBand: "",
  referral: "",
  screen: 1,
  accountSaved: false,
  ...patch,
});

const answers = (patch: Partial<OnboardingAnswers>): OnboardingAnswers => ({
  planningStage: "PLANNING_WITH_VENUE",
  firstName: "Марія",
  partnerFirstName: "Андрій",
  date: "2027-06-12",
  dateUndecided: false,
  city: "Львів",
  cityUndecided: false,
  guestBand: "50-100",
  ...patch,
});

describe("onboarding dates", () => {
  it("validates real calendar dates", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("12.06.2027")).toBe(false);
  });

  it("normalizes legacy ДД.ММ.РРРР drafts", () => {
    expect(normalizeWeddingDate("12.06.2027")).toBe("2027-06-12");
    expect(normalizeWeddingDate("31.02.2027")).toBe("");
    expect(normalizeWeddingDate(" 2027-06-12 ")).toBe("2027-06-12");
  });

  it("round-trips picker dates in local time and formats for display", () => {
    const local = fromIsoDate("2027-06-12");
    expect(local && toIsoDate(local)).toBe("2027-06-12");
    expect(formatUkDate("2027-06-12")).toBe("12.06.2027");
    expect(formatUkDate("")).toBe("");
  });

  it("falls back to a year from now", () => {
    expect(fallbackWeddingDate(new Date(2026, 10, 30))).toBe("2027-11-30");
  });
});

describe("onboarding flow", () => {
  it("resumes after the account form only when signed in", () => {
    expect(resumeScreen(draft({ screen: "2.2", accountSaved: true }), false)).toBe("2.1");
    expect(resumeScreen(draft({ screen: 3, accountSaved: true }), false)).toBe("2.1");
    expect(resumeScreen(draft({ screen: 2 }), false)).toBe(2);
    expect(resumeScreen(draft({ screen: "2.1", accountSaved: true }), true)).toBe("2.2");
    expect(resumeScreen(draft({ screen: 3, accountSaved: true }), true)).toBe(3);
  });

  it("maps sub-screens to the stepper", () => {
    expect(visualStep("2.1")).toBe(2);
    expect(visualStep("2.2")).toBe(2);
    expect(visualStep(3)).toBe(3);
  });

  it("validates steps with the web texts", () => {
    expect(validateBasics(answers({ partnerFirstName: " " }))).toBe("Заповни імена для вас обох");
    expect(validateBasics(answers({ date: "" }))).toBe("Обери дату весілля або познач «Ми ще вирішуємо»");
    expect(validateBasics(answers({ date: "", dateUndecided: true }))).toBeNull();
    expect(validateDetails(answers({ city: "" }))).toBe("Вкажи місто або обери «Ще не знаємо»");
    expect(validateDetails(answers({ guestBand: "" }))).toBe("Обери орієнтовну кількість гостей");
    expect(validateDetails(answers({ city: "", cityUndecided: true }))).toBeNull();
  });

  it("checks email shape", () => {
    expect(looksLikeEmail("a@b.co")).toBe(true);
    expect(looksLikeEmail("a@b")).toBe(false);
  });
});

describe("weddingPayload", () => {
  it("builds the upsertWedding body", () => {
    expect(weddingPayload(answers({}))).toEqual({
      date: "2027-06-12",
      city: "Львів",
      guests: 75,
      budget: 0,
      partnerOneName: "Марія",
      partnerTwoName: "Андрій",
      planningStage: "PLANNING_WITH_VENUE",
      dateUndecided: false,
      cityUndecided: false,
      guestsUndecided: false,
    });
  });

  it("uses fallbacks for undecided answers", () => {
    const payload = weddingPayload(
      answers({ dateUndecided: true, cityUndecided: true, city: "", guestBand: "unknown" }),
      new Date(2026, 10, 30),
    );
    expect(payload).toMatchObject({
      date: "2027-11-30",
      dateUndecided: true,
      city: "Ще вирішуємо",
      cityUndecided: true,
      guests: 1,
      guestsUndecided: true,
    });
  });
});

describe("parseOnboardingDraft", () => {
  it("fills defaults and rejects broken drafts", () => {
    expect(parseOnboardingDraft(JSON.stringify({ screen: "2.1", firstName: "Марія" }))).toMatchObject({
      screen: "2.1",
      firstName: "Марія",
      planningStage: "PLANNING_WITH_VENUE",
      accountSaved: false,
    });
    expect(parseOnboardingDraft(JSON.stringify({ screen: 7 }))).toBeNull();
    expect(parseOnboardingDraft("{oops")).toBeNull();
    expect(parseOnboardingDraft(null)).toBeNull();
  });
});
