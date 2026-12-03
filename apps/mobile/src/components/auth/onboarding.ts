// Логіка онбордингу реєстрації. Еталон — apps/web/src/components/register-form.tsx:
// у вебі ці функції живуть усередині компонента, тому тут переписані 1:1 (тести поруч).
import type { OnboardingDraft, OnboardingScreen } from "@/lib/onboarding-draft";

export type PlanningStage =
  | "NOT_ENGAGED"
  | "EXPLORING"
  | "PLANNING_NO_VENUE"
  | "PLANNING_WITH_VENUE"
  | "FINAL_DETAILS";

export const DEFAULT_PLANNING_STAGE: PlanningStage = "PLANNING_WITH_VENUE";

export const PLANNING_OPTIONS: { value: PlanningStage; label: string }[] = [
  { value: "NOT_ENGAGED", label: "Ще не заручені" },
  { value: "EXPLORING", label: "Щойно заручилися і поки придивляємося" },
  { value: "PLANNING_NO_VENUE", label: "Почали планувати, але ще не забронювали місце" },
  { value: "PLANNING_WITH_VENUE", label: "Плануємо весілля і вже забронювали місце" },
  { value: "FINAL_DETAILS", label: "Майже все готово, лишилися лише деталі" },
];

export const STEPS = [
  { n: 1, label: "Початок" },
  { n: 2, label: "Основне" },
  { n: 3, label: "Завершення" },
] as const;

export const GUEST_BANDS = [
  { id: "upto30", label: "До 30", guests: 30 },
  { id: "30-50", label: "30-50", guests: 40 },
  { id: "50-100", label: "50-100", guests: 75 },
  { id: "100-150", label: "100-150", guests: 125 },
  { id: "150-200", label: "150-200", guests: 175 },
  { id: "over200", label: "Понад 200", guests: 250 },
  { id: "unknown", label: "Ще не знаємо", guests: null },
] as const;

export const REFERRAL_OPTIONS = [
  "Google",
  "Instagram",
  "TikTok",
  "Facebook",
  "YouTube",
  "Порадили друзі або знайомі",
  "Інше",
  "Не пам'ятаю",
] as const;

export const MIN_PASSWORD = 8;
export const NAME_MAX = 40;

export function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function ukDateToIso(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return isIsoDate(iso) ? iso : null;
}

export function isIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** ISO або старий формат ДД.ММ.РРРР зі старих чернеток. */
export function normalizeWeddingDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (isIsoDate(trimmed)) return trimmed;
  return ukDateToIso(trimmed) ?? "";
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Локальна дата → YYYY-MM-DD (пікер повертає Date у часовому поясі пристрою). */
export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** YYYY-MM-DD → локальна дата для пікера. */
export function fromIsoDate(value: string) {
  if (!isIsoDate(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** YYYY-MM-DD → ДД.ММ.РРРР (як показує поле дати у вебі з українською локаллю). */
export function formatUkDate(value: string) {
  if (!isIsoDate(value)) return "";
  const [year, month, day] = value.split("-");
  return `${day}.${month}.${year}`;
}

export function fallbackWeddingDate(now = new Date()) {
  const date = new Date(now);
  date.setFullYear(date.getFullYear() + 1);
  return toIsoDate(date);
}

export function isPlanningStage(value: string): value is PlanningStage {
  return PLANNING_OPTIONS.some((option) => option.value === value);
}

/**
 * З якого екрана продовжити онбординг (як useEffect у register-form.tsx):
 * акаунт уже створено — не показуємо форму акаунта; акаунта ще немає — не пускаємо далі неї.
 */
export function resumeScreen(draft: OnboardingDraft, signedIn: boolean): OnboardingScreen {
  if (signedIn && draft.accountSaved) return draft.screen === "2.1" ? "2.2" : draft.screen;
  if (!signedIn) return draft.screen === 3 || draft.screen === "2.2" ? "2.1" : draft.screen;
  return 1;
}

/** Номер кроку в степері: 2.1 і 2.2 — це «Основне». */
export function visualStep(screen: OnboardingScreen) {
  return screen === "2.1" || screen === "2.2" ? 2 : screen;
}

export type OnboardingAnswers = {
  planningStage: PlanningStage;
  firstName: string;
  partnerFirstName: string;
  date: string;
  dateUndecided: boolean;
  city: string;
  cityUndecided: boolean;
  guestBand: string;
};

/** Помилка кроку «Основне» або null (тексти як у вебі). */
export function validateBasics(answers: Pick<OnboardingAnswers, "firstName" | "partnerFirstName" | "date" | "dateUndecided">) {
  if (!answers.firstName.trim() || !answers.partnerFirstName.trim()) return "Заповни імена для вас обох";
  if (!answers.dateUndecided && !isIsoDate(answers.date)) return "Обери дату весілля або познач «Ми ще вирішуємо»";
  return null;
}

/** Помилка кроку «Розкажіть більше» або null. */
export function validateDetails(answers: Pick<OnboardingAnswers, "city" | "cityUndecided" | "guestBand">) {
  if (!answers.cityUndecided && !answers.city.trim()) return "Вкажи місто або обери «Ще не знаємо»";
  if (!answers.guestBand) return "Обери орієнтовну кількість гостей";
  return null;
}

export function partnerNames(answers: Pick<OnboardingAnswers, "firstName" | "partnerFirstName">) {
  return {
    partnerOneName: answers.firstName.trim().slice(0, 80),
    partnerTwoName: answers.partnerFirstName.trim().slice(0, 80),
  };
}

/** Тіло upsertWedding (як saveWedding у register-form.tsx). */
export function weddingPayload(answers: OnboardingAnswers, now = new Date()) {
  const band = GUEST_BANDS.find((item) => item.id === answers.guestBand);
  const guests = !band || band.guests === null ? { guests: 1, guestsUndecided: true } : { guests: band.guests, guestsUndecided: false };
  const cityUndecided = answers.cityUndecided || !answers.city.trim();
  const dateUndecided = answers.dateUndecided || !isIsoDate(answers.date);
  return {
    // API вимагає дату: поки її немає, шлемо тимчасову й прапорець dateUndecided.
    date: dateUndecided ? fallbackWeddingDate(now) : answers.date,
    dateUndecided,
    city: cityUndecided ? "Ще вирішуємо" : answers.city.trim(),
    guests: guests.guests,
    budget: 0,
    ...partnerNames(answers),
    planningStage: answers.planningStage,
    cityUndecided,
    guestsUndecided: guests.guestsUndecided,
  };
}
