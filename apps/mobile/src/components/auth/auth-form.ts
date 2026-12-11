// Перевірка полів входу й реєстрації: текст помилки під полем або null.
// Кнопки дій лишаються активними — що не так, підказує саме поле (без «мертвих» сірих кнопок).
import { isIsoDate, looksLikeEmail } from "./onboarding";

export type AuthField = "firstName" | "partnerFirstName" | "date" | "email" | "password" | "city" | "guests";
export type FieldErrors = Partial<Record<AuthField, string>>;

export function emailError(value: string): string | null {
  if (!value.trim()) return "Вкажіть електронну пошту";
  if (!looksLikeEmail(value)) return "Перевірте адресу пошти";
  return null;
}

export function passwordError(value: string, min: number): string | null {
  if (!value) return "Вкажіть пароль";
  if (value.length < min) return `Щонайменше ${min} символів`;
  return null;
}

/** Помилки з null-значеннями прибрано; порожній об'єкт — усе гаразд. */
function compact(errors: Record<string, string | null>): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors;
}

export function hasErrors(errors: FieldErrors) {
  return Object.keys(errors).length > 0;
}

export function loginErrors(input: { email: string; password: string }, minPassword: number): FieldErrors {
  return compact({ email: emailError(input.email), password: passwordError(input.password, minPassword) });
}

/** Крок «Основне»: імена й дата. */
export function basicsErrors(answers: { firstName: string; partnerFirstName: string; date: string; dateUndecided: boolean }): FieldErrors {
  return compact({
    firstName: answers.firstName.trim() ? null : "Вкажіть ваше імʼя",
    partnerFirstName: answers.partnerFirstName.trim() ? null : "Вкажіть імʼя партнера / партнерки",
    date: answers.dateUndecided || isIsoDate(answers.date) ? null : "Оберіть дату або позначте «Ми ще вирішуємо»",
  });
}

/** Крок «Деталі весілля»: місто й гості. */
export function detailsErrors(answers: { city: string; cityUndecided: boolean; guestBand: string }): FieldErrors {
  return compact({
    city: answers.cityUndecided || answers.city.trim() ? null : "Вкажіть місто або оберіть «Ще не знаємо»",
    guests: answers.guestBand ? null : "Оберіть орієнтовну кількість гостей",
  });
}

/** Прибрати помилку одного поля, коли його змінили. */
export function withoutError(errors: FieldErrors, field: AuthField): FieldErrors {
  if (!(field in errors)) return errors;
  const next = { ...errors };
  delete next[field];
  return next;
}
