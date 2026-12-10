// Коли ненав'язливо спитати про відгук (чиста логіка, без сховища й UI) — спільне для вебу й апки.
// Питаємо, лише коли людина точно користується fata.studio: минуло 30+ днів від першого відкриття
// й було 8+ різних днів у кабінеті. Щонайбільше 3 рази, між ними — 30 днів. Відповіла — більше не питаємо.
// Стан живе на пристрої (апка — сховище апки, веб — localStorage), день — локальна дата "YYYY-MM-DD".

export const FEEDBACK_PROMPT = {
  minDaysSinceFirstVisit: 30,
  minActiveDays: 8,
  maxAsks: 3,
  daysBetweenAsks: 30,
} as const;

export type FeedbackPromptState = {
  /** Перший день, коли відкрили Огляд */
  firstVisit: string;
  /** Останній день у апці і скільки різних днів набралось */
  lastVisit: string;
  activeDays: number;
  /** Скільки разів показали картку і коли востаннє */
  asks: number;
  lastAsk: string | null;
  /** Картку закрили хрестиком у цей день — до кінця дня не показуємо */
  hiddenOn: string | null;
  /** Оцінку надіслано — більше не питаємо */
  done: boolean;
};

export function todayKey(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function daysBetween(from: string, to: string) {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function initialPromptState(today: string): FeedbackPromptState {
  return { firstVisit: today, lastVisit: today, activeDays: 1, asks: 0, lastAsk: null, hiddenOn: null, done: false };
}

/** Новий день у апці додає один активний день. */
export function recordVisit(state: FeedbackPromptState, today: string): FeedbackPromptState {
  if (state.lastVisit === today) return state;
  return { ...state, lastVisit: today, activeDays: state.activeDays + 1 };
}

function canAskAgain(state: FeedbackPromptState, today: string) {
  const rules = FEEDBACK_PROMPT;
  if (state.done || state.asks >= rules.maxAsks) return false;
  if (daysBetween(state.firstVisit, today) < rules.minDaysSinceFirstVisit) return false;
  if (state.activeDays < rules.minActiveDays) return false;
  return state.lastAsk === null || daysBetween(state.lastAsk, today) >= rules.daysBetweenAsks;
}

/**
 * Чи показати картку сьогодні. Показ рахується як одне питання: картка лишається до кінця
 * дня (поки її не закрили), а наступного разу спитаємо не раніше ніж через 30 днів.
 */
export function promptForToday(
  state: FeedbackPromptState,
  today: string,
): { visible: boolean; state: FeedbackPromptState } {
  if (state.done || state.hiddenOn === today) return { visible: false, state };
  if (state.lastAsk === today) return { visible: true, state };
  if (!canAskAgain(state, today)) return { visible: false, state };
  return { visible: true, state: { ...state, asks: state.asks + 1, lastAsk: today } };
}

export function dismissPrompt(state: FeedbackPromptState, today: string): FeedbackPromptState {
  return { ...state, hiddenOn: today };
}

export function completePrompt(state: FeedbackPromptState): FeedbackPromptState {
  return { ...state, done: true };
}

/** Лише для тестової збірки: стан «пора питати» — місяць у апці, 8 днів, ще не питали. */
export function readyPromptState(today: string): FeedbackPromptState {
  const first = new Date(`${today}T00:00:00Z`);
  first.setUTCDate(first.getUTCDate() - FEEDBACK_PROMPT.minDaysSinceFirstVisit);
  return {
    ...initialPromptState(first.toISOString().slice(0, 10)),
    lastVisit: today,
    activeDays: FEEDBACK_PROMPT.minActiveDays,
  };
}

/** Перевіряє збережений JSON: зіпсований чи старий стан — починаємо з нуля. */
export function parsePromptState(raw: string | null, today: string): FeedbackPromptState {
  if (!raw) return initialPromptState(today);
  try {
    const value: unknown = JSON.parse(raw);
    if (isPromptState(value)) return value;
  } catch {
    /* зіпсовано — з нуля */
  }
  return initialPromptState(today);
}

function isPromptState(value: unknown): value is FeedbackPromptState {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.firstVisit === "string" &&
    typeof v.lastVisit === "string" &&
    typeof v.activeDays === "number" &&
    typeof v.asks === "number" &&
    (v.lastAsk === null || typeof v.lastAsk === "string") &&
    (v.hiddenOn === null || typeof v.hiddenOn === "string") &&
    typeof v.done === "boolean"
  );
}

/** Текст листа в «Відгуки» (той самий канал, що й повна форма). */
export function quickFeedbackMessage(rating: number, comment = "", from: "app" | "web" = "app") {
  const title = from === "app" ? "Швидкий відгук з апки" : "Швидкий відгук із сайту";
  return [title, `Оцінка продукту: ${rating}/10`, comment.trim() || null]
    .filter(Boolean)
    .join("\n\n");
}
