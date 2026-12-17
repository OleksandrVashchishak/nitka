"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AuthUser,
  googleAuthRequest,
  loginRequest,
  logoutRequest,
  meRequest,
  refreshRequest,
  registerRequest,
} from "@/lib/auth-api";
import { requestGoogleCode } from "@/lib/google-auth";
import { toast } from "@/lib/toast";

type AuthState = {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  hydrated: boolean;
  setHydrated: (value: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (
    input: {
      email: string;
      password: string;
      name: string;
      role: "COUPLE";
    },
    options?: { silent?: boolean },
  ) => Promise<void>;
  /**
   * Вхід / реєстрація через Google (popup). `created` — акаунт щойно створено.
   * GoogleCancelledError — користувач закрив вікно.
   */
  loginWithGoogle: (options?: {
    name?: string;
    silent?: boolean;
  }) => Promise<{ created: boolean }>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      hydrated: false,
      setHydrated: (value) => set({ hydrated: value }),

      login: async (email, password) => {
        const data = await loginRequest({ email, password });
        set({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        toast.success("Вітаємо знову", data.user.name);
      },

      register: async (input, options) => {
        const data = await registerRequest(input);
        set({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        if (!options?.silent) {
          toast.success("Акаунт створено", "Ласкаво просимо");
        }
        if (data.verificationRequired) {
          toast.info(
            "Підтвердь email",
            `Ми надіслали лист на ${data.user.email}`,
          );
        }
      },

      loginWithGoogle: async (options) => {
        const code = await requestGoogleCode();
        const data = await googleAuthRequest({ code, name: options?.name });
        set({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        if (!options?.silent) {
          if (data.created) toast.success("Акаунт створено", "Ласкаво просимо");
          else toast.success("Вітаємо знову", data.user.name);
        }
        return { created: data.created };
      },

      logout: async () => {
        const token = get().accessToken;
        try {
          if (token) await logoutRequest(token);
        } finally {
          set({ user: null, accessToken: null, refreshToken: null });
          toast.info("Ви вийшли з акаунта");
        }
      },

      restoreSession: async () => {
        const { accessToken, refreshToken } = get();
        if (!accessToken && !refreshToken) return;

        try {
          if (accessToken) {
            const user = await meRequest(accessToken);
            set({ user });
            return;
          }
        } catch {
          /* try refresh */
        }

        if (!refreshToken) {
          set({ user: null, accessToken: null, refreshToken: null });
          return;
        }

        try {
          const data = await refreshRequest(refreshToken);
          set({
            user: data.user,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
          });
        } catch {
          set({ user: null, accessToken: null, refreshToken: null });
        }
      },
    }),
    {
      name: "nitka-auth",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
