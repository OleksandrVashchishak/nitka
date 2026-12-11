// Вітальний екран показуємо лише тим, хто ще жодного разу не входив на цьому телефоні.
// Прапорець ставиться, щойно з'являється сесія (вхід або реєстрація), і переживає вихід з акаунта.
import { create } from "zustand";

import { getItem, setItem } from "@/lib/storage";

const KEY = "fata.welcome-seen";

type WelcomeState = {
  seen: boolean;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  markSeen: () => void;
};

export const useWelcomeStore = create<WelcomeState>()((set, get) => ({
  seen: false,
  hydrated: false,

  hydrate: async () => {
    set({ seen: (await getItem(KEY)) === "1", hydrated: true });
  },

  markSeen: () => {
    if (get().seen) return;
    set({ seen: true });
    void setItem(KEY, "1");
  },
}));
