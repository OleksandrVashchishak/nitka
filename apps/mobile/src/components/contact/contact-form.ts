// Логіка форм «Підтримка» і «Відгуки і пропозиції» (крок 2.9). Еталон — support-page.tsx
// і feedback-page.tsx вебу: там вона всередині компонентів, тож тут — чисті функції з тестами.
// Надсилання — спільний веб-шар @/lib/contact-api.
import type { AuthUser } from "@/lib/auth-api";
import type { Wedding } from "@/lib/dashboard-api";

export const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const QUESTIONS = [
  {
    key: "liked",
    label: "Що вам подобається в нашому продукті?",
    placeholder: "Напишіть, що вам сподобалося",
  },
  {
    key: "improve",
    label: "Що можна було б покращити?",
    placeholder: "Напишіть, що можна вдосконалити",
  },
  {
    key: "disliked",
    label: "Що вам не подобається?",
    placeholder: "Напишіть, що вас не влаштовує",
  },
  {
    key: "extra",
    label: "Маєте що додати?",
    placeholder: "Напишіть будь що, що хочеться нам повідомити",
  },
] as const;

export type QuestionKey = (typeof QUESTIONS)[number]["key"];
export type FeedbackAnswers = Record<QuestionKey, string>;

export const EMPTY_ANSWERS: FeedbackAnswers = { liked: "", improve: "", disliked: "", extra: "" };

/** Ліміти полів як у вебі (і в CreateContactDto API). */
export const LIMITS = { name: 120, email: 254, message: 5000, answer: 1200 } as const;

/** Ім'я й email для форми: ім'я першого партнера весілля, інакше ім'я акаунта. */
export function contactDefaults(wedding: Pick<Wedding, "partnerOneName"> | null | undefined, user: Pick<AuthUser, "name" | "email"> | null) {
  return {
    name: wedding?.partnerOneName?.trim() || user?.name?.trim() || "",
    email: user?.email?.trim() || "",
  };
}

export const FEEDBACK_EMPTY_ERROR = "Поставте оцінку або напишіть відгук";

/** Тап по обраній оцінці знімає її, як у вебі. */
export function toggleRating(current: number | null, value: number) {
  return current === value ? null : value;
}

/** Текст листа з відгуку або null, якщо немає ні оцінки, ні відповідей. */
export function feedbackMessage(rating: number | null, answers: FeedbackAnswers) {
  const filled = QUESTIONS.filter((q) => answers[q.key].trim());
  if (rating == null && filled.length === 0) return null;
  return [
    "Відгук і пропозиції",
    rating != null ? `Оцінка продукту: ${rating}/10` : null,
    ...filled.map((q) => `${q.label}\n${answers[q.key].trim()}`),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function sendErrorText(error: unknown) {
  return error instanceof Error ? error.message : "Не вдалося надіслати";
}
