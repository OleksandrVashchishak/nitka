import { deleteAccountDescription } from "@/lib/delete-account";
import type { Wedding } from "@/lib/dashboard-api";

import {
  coupleLabel,
  dayPlanHtml,
  exportFileName,
  isWeddingOwner,
  partnerState,
  passwordError,
  shortWeddingDate,
  weddingPatchPayload,
} from "./settings";
import { applyPrefsPatch, DEFAULT_NOTIFICATION_PREFS, notificationsIntro, notificationTopics } from "./notification-prefs";

function wedding(patch: Partial<Wedding> = {}): Wedding {
  return {
    id: "w1",
    date: "2026-08-15T00:00:00.000Z",
    city: "Київ",
    guests: 80,
    budget: 10000,
    partnerOneName: "Марія Коваль",
    partnerTwoName: "Андрій",
    couplePhotoUrl: null,
    planningStage: null,
    cityUndecided: false,
    guestsUndecided: false,
    ...patch,
  } as Wedding;
}

test("підпис пари: перші слова імен, запасні варіанти", () => {
  expect(coupleLabel(wedding(), "Оля")).toBe("Марія & Андрій");
  expect(coupleLabel(wedding({ partnerOneName: "", partnerTwoName: "" }), "Оля Іваненко")).toBe("Оля");
  expect(coupleLabel(null, "")).toBe("Пара");
});

test("коротка дата: dd.mm.yy, без дати — порожньо", () => {
  expect(shortWeddingDate(wedding())).toBe("15.08.26");
  expect(shortWeddingDate(wedding({ dateUndecided: true } as Partial<Wedding>))).toBe("");
  expect(shortWeddingDate(null)).toBe("");
});

test("партнер: підтверджений учасник або форма з іменем", () => {
  expect(partnerState(wedding())).toEqual({ status: "form", name: "Андрій" });
  const joined = wedding({
    members: [{ id: "m1", role: "PARTNER", user: { id: "u2", name: "Андрій К", email: "a@x.ua" } }],
  });
  expect(partnerState(joined)).toEqual({ status: "confirmed", name: "Андрій К", email: "a@x.ua" });
});

test("власник чи партнер — різний текст видалення", () => {
  expect(isWeddingOwner(wedding())).toBe(true);
  expect(isWeddingOwner(wedding({ myRole: "PARTNER" }))).toBe(false);
  expect(isWeddingOwner(null)).toBe(false);
  expect(deleteAccountDescription(wedding())).toMatch(/весілля з усіма даними/);
  expect(deleteAccountDescription(wedding({ members: [{ id: "1", role: "PARTNER", user: { id: "u", name: "А", email: "a@x.ua" } }] }))).toMatch(/перейде партнерові/);
  expect(deleteAccountDescription(wedding({ myRole: "PARTNER" }))).toMatch(/лишиться в партнера/);
  expect(deleteAccountDescription(null)).toMatch(/відновити акаунт і дані не вийде/);
});

test("пароль: поточний, мінімум 8, збіг", () => {
  const ok = { currentPassword: "old", newPassword: "12345678", confirmPassword: "12345678" };
  expect(passwordError(ok)).toBeNull();
  expect(passwordError({ ...ok, currentPassword: "" })).toBe("Введіть поточний пароль");
  expect(passwordError({ ...ok, newPassword: "1234567", confirmPassword: "1234567" })).toMatch(/8 символів/);
  expect(passwordError({ ...ok, confirmPassword: "87654321" })).toBe("Паролі не збігаються");
});

test("payload весілля: поточні поля + зміни", () => {
  const body = weddingPatchPayload(wedding(), { partnerOneName: "Оля" });
  expect(body).toMatchObject({ partnerOneName: "Оля", partnerTwoName: "Андрій", city: "Київ", guests: 80 });
});

test("імена файлів експорту", () => {
  const day = new Date(2026, 11, 3);
  expect(exportFileName("guests", day)).toBe("fata-guests-2026-12-03.csv");
  expect(exportFileName("budget", day)).toBe("fata-budget-2026-12-03.csv");
  expect(exportFileName("dayplan", day)).toBe("fata-day-plan-2026-12-03.pdf");
});

test("HTML плану дня: події за часом, екранування, порожній стан", () => {
  const html = dayPlanHtml("15 серпня 2026", [
    { id: "2", title: "Банкет <зал>", time: "18:00", durationMin: 240 },
    { id: "1", title: "Церемонія", time: "15:00", durationMin: 30 },
  ]);
  expect(html.indexOf("Церемонія")).toBeLessThan(html.indexOf("Банкет"));
  expect(html).toContain("Банкет &lt;зал&gt;");
  expect(dayPlanHtml("—", [])).toContain("Подій поки немає");
});

describe("сповіщення", () => {
  const solo = { hasPartner: false, partnerName: null };
  const couple = { hasPartner: true, partnerName: "Роман" };

  test("«Дії партнера» — лише коли партнер приєднався", () => {
    expect(notificationTopics(solo).map((t) => t.key)).not.toContain("partnerActivity");
    const partner = notificationTopics(couple).find((t) => t.key === "partnerActivity");
    expect(partner?.description).toBe("Що Роман додає або змінює");
  });

  test("вступ згадує партнера в родовому відмінку", () => {
    expect(notificationsIntro(solo)).toBe("Оберіть, про що вам нагадувати.");
    expect(notificationsIntro(couple)).toBe(
      "Оберіть, про що вам нагадувати. Налаштування діють лише для вас — у Романа свої.",
    );
    expect(notificationsIntro({ hasPartner: true, partnerName: null })).toContain("у партнера свої");
  });

  test("оптимістичний патч: канали — всередині channels", () => {
    const next = applyPrefsPatch(DEFAULT_NOTIFICATION_PREFS, { email: false, taskFrequency: "less", tips: false });
    expect(next.channels).toEqual({ push: true, email: false });
    expect(next.taskFrequency).toBe("less");
    expect(next.tips).toBe(false);
    expect(next).not.toHaveProperty("email");
  });
});
