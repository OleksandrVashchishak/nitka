// Чернетка онбордингу реєстрації (крок 2.1). У вебі — localStorage у lib/onboarding-draft.ts
// (той файл тут не працює: localStorage немає), тому типи беремо з вебу, а зберігаємо в
// expo-secure-store через src/lib/storage.ts. Чернетка переживає перезапуск апки.
//
// `active` — онбординг іде після створення акаунта: сесія вже є, але в кабінет ще рано
// (екрани «Розкажіть більше» і «Усе готово»). Root-guard у src/app/_layout.tsx це враховує.
import { create } from "zustand";

import type { OnboardingDraft, OnboardingScreen } from "@/lib/onboarding-draft";
import { getItem, removeItem, setItem } from "@/lib/storage";

const KEY = "fata.onboarding.v1";

function isScreen(value: unknown): value is OnboardingScreen {
  return value === 1 || value === 2 || value === "2.1" || value === "2.2" || value === 3;
}

/** Розбір збереженої чернетки з тими самими дефолтами, що й loadOnboardingDraft у вебі. */
export function parseOnboardingDraft(raw: string | null): OnboardingDraft | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<OnboardingDraft> | null;
    if (!parsed || !isScreen(parsed.screen)) return null;
    return {
      planningStage: parsed.planningStage ?? "PLANNING_WITH_VENUE",
      firstName: parsed.firstName ?? "",
      partnerFirstName: parsed.partnerFirstName ?? "",
      date: parsed.date ?? "",
      dateUndecided: Boolean(parsed.dateUndecided),
      city: parsed.city ?? "",
      cityUndecided: Boolean(parsed.cityUndecided),
      guestBand: parsed.guestBand ?? "",
      referral: parsed.referral ?? "",
      screen: parsed.screen,
      accountSaved: Boolean(parsed.accountSaved),
    };
  } catch {
    return null;
  }
}

type OnboardingState = {
  draft: OnboardingDraft | null;
  active: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  save: (draft: OnboardingDraft) => void;
  setActive: (active: boolean) => void;
  clear: () => void;
  /** Акаунт створено через Google на вході: весілля ще немає — онбординг з першого кроку. */
  startForNewAccount: () => void;
};

export const useOnboardingStore = create<OnboardingState>()((set) => ({
  draft: null,
  active: false,
  hydrated: false,

  hydrate: async () => {
    const draft = parseOnboardingDraft(await getItem(KEY));
    set({ draft, active: Boolean(draft?.accountSaved), hydrated: true });
  },

  save: (draft) => {
    set({ draft });
    void setItem(KEY, JSON.stringify(draft));
  },

  setActive: (active) => set({ active }),

  clear: () => {
    set({ draft: null, active: false });
    void removeItem(KEY);
  },

  startForNewAccount: () => {
    const draft: OnboardingDraft = {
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
      accountSaved: true,
    };
    set({ draft, active: true });
    void setItem(KEY, JSON.stringify(draft));
  },
}));
