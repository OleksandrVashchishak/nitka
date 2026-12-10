// Чиста логіка Налаштувань (крок 2.6) — з couple-settings-page.tsx і settings-password-card.tsx вебу.
import type { DayPlanEvent } from "@/lib/day-plan";
import { formatDurationUk, sortDayPlanEvents } from "@/lib/day-plan";
import type { upsertWedding, Wedding } from "@/lib/dashboard-api";
import { knownWeddingDate } from "@/lib/known-wedding-date";

export type SettingsSection = "profile" | "security" | "notifications";

/** SETTINGS_TAB_TITLES вебу */
export const SECTION_TITLES: Record<SettingsSection, string> = {
  profile: "Профіль",
  security: "Безпека і дані",
  notifications: "Сповіщення",
};

export type WeddingPatch = Partial<
  Pick<Parameters<typeof upsertWedding>[0], "partnerOneName" | "partnerTwoName" | "couplePhotoUrl" | "date" | "dateUndecided">
>;

/** Тіло upsertWedding: поточне весілля + зміни (persistWeddingPatch у вебі). */
export function weddingPatchPayload(wedding: Wedding, patch: WeddingPatch): Parameters<typeof upsertWedding>[0] {
  return {
    date: wedding.date,
    city: wedding.city,
    guests: wedding.guests,
    budget: wedding.budget,
    partnerOneName: wedding.partnerOneName,
    partnerTwoName: wedding.partnerTwoName,
    couplePhotoUrl: wedding.couplePhotoUrl,
    planningStage: wedding.planningStage,
    cityUndecided: wedding.cityUndecided,
    guestsUndecided: wedding.guestsUndecided,
    ...patch,
  };
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

/** «Марія & Андрій» під фото (coupleLabel у вебі). */
export function coupleLabel(wedding: Wedding | null | undefined, fallbackName: string) {
  const one = firstName(wedding?.partnerOneName || fallbackName);
  const two = firstName(wedding?.partnerTwoName || "");
  if (one && two) return `${one} & ${two}`;
  return one || two || "Пара";
}

/** Ім'я в «Особистих даних»: partnerOneName або ім'я акаунта. */
export function profileName(wedding: Wedding | null | undefined, userName: string) {
  return wedding?.partnerOneName?.trim() || userName.trim();
}

/** 2026-08-15 → 15.08.26 (formatShortDate у вебі); без дати — порожньо. */
export function shortWeddingDate(wedding: Wedding | null | undefined) {
  const iso = wedding ? knownWeddingDate(wedding) : null;
  const match = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  if (!match) return "";
  const [, yyyy, mm, dd] = match;
  return `${dd}.${mm}.${yyyy.slice(-2)}`;
}

export type PartnerState =
  | { status: "confirmed"; name: string; email: string }
  | { status: "form"; name: string };

/** Партнер приєднався — рядок «Підтверджено», інакше форма з іменем partnerTwoName. */
export function partnerState(wedding: Wedding | null | undefined): PartnerState {
  const member = (wedding?.members ?? []).find((m) => m.role === "PARTNER");
  if (member) return { status: "confirmed", name: member.user.name, email: member.user.email };
  return { status: "form", name: wedding?.partnerTwoName?.trim() ?? "" };
}

/** Видалення акаунта: власник знищує весілля, партнер — лише свій доступ. */
export function isWeddingOwner(wedding: Wedding | null | undefined) {
  return Boolean(wedding) && wedding?.myRole !== "PARTNER";
}

export function deleteAccountText(isOwner: boolean) {
  return isOwner
    ? "Видалення акаунта знищить весілля і всі дані (гості, бюджет, план дня тощо). Цю дію не можна скасувати."
    : "Видалення акаунта прибере ваш доступ і всі повʼязані з акаунтом дані. Цю дію не можна скасувати.";
}

export const PASSWORD_MIN = 8;

export type PasswordInput = { currentPassword: string; newPassword: string; confirmPassword: string };

/** Помилка форми «Зміна пароля» або null (handleSubmit у вебі). */
export function passwordError({ currentPassword, newPassword, confirmPassword }: PasswordInput) {
  if (!currentPassword) return "Введіть поточний пароль";
  if (newPassword.length < PASSWORD_MIN) return "Новий пароль має бути щонайменше 8 символів";
  if (newPassword !== confirmPassword) return "Паролі не збігаються";
  return null;
}

export type ExportId = "guests" | "budget" | "dayplan";

/**
 * EXPORT_ITEMS вебу без форматів у назві: у вебі «Бюджет (XLS)» насправді CSV,
 * а на телефоні формат не важливий — файл іде в «Поділитися».
 */
export const EXPORT_ITEMS: { id: ExportId; label: string; icon: "guests" | "budget" | "dayplan" }[] = [
  { id: "guests", label: "Список гостей", icon: "guests" },
  { id: "budget", label: "Бюджет", icon: "budget" },
  { id: "dayplan", label: "План дня", icon: "dayplan" },
];

/** fata-guests-2026-12-03.csv — stamp() у вебі. */
export function exportFileName(id: ExportId, now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const base = id === "dayplan" ? "day-plan" : id;
  return `fata-${base}-${stamp}.${id === "dayplan" ? "pdf" : "csv"}`;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * HTML для PDF плану дня (expo-print). Той самий вигляд, що й renderDayPlanJpeg у вебі:
 * «План дня», дата, рядки «час — назва — тривалість» через один з сірим фоном.
 */
export function dayPlanHtml(dateLabel: string, events: DayPlanEvent[]) {
  const sorted = sortDayPlanEvents(events);
  const rows = sorted.length
    ? sorted
        .map(
          (event) =>
            `<tr><td class="time">${escapeHtml(event.time)}</td><td>${escapeHtml(event.title)}</td><td class="dur">${escapeHtml(formatDurationUk(event.durationMin))}</td></tr>`,
        )
        .join("")
    : `<tr><td class="empty" colspan="3">Подій поки немає</td></tr>`;
  return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 48px; }
body { font-family: -apple-system, Roboto, "Segoe UI", sans-serif; color: #111111; margin: 0; }
h1 { font-size: 28px; font-weight: 600; margin: 0 0 8px; }
.date { font-size: 16px; color: #666666; margin: 0 0 32px; }
table { width: 100%; border-collapse: collapse; font-size: 15px; }
td { padding: 12px; }
tr:nth-child(odd) td { background: #f7f7f5; }
.time { font-weight: 600; width: 60px; }
.dur { text-align: right; color: #666666; font-size: 13px; white-space: nowrap; }
.empty { color: #888888; background: #ffffff !important; padding-left: 0; }
</style></head><body><h1>План дня</h1><p class="date">${escapeHtml(dateLabel)}</p><table>${rows}</table></body></html>`;
}
