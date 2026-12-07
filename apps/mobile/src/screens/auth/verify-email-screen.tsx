// Посилання з листа «Підтвердіть пошту» (крок 4.5a): fatastudio://verify-email?token=…
// (після кроку 0.7 — і https://fata.studio/verify-email). Еталон — apps/web/src/app/verify-email/page.tsx
// і email-confirmed-form.tsx: у вебі це дві сторінки, тут — один екран із трьома станами.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthBackLink, AuthShell } from "@/components/auth/auth-shell";
import { verifyEmailRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";

type Status = { kind: "verifying" } | { kind: "done" } | { kind: "failed"; message: string };

export function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const token = params.token ?? "";
  // Друге посилання, відкрите поверх цього екрана, міняє лише параметри — key перезапускає перевірку.
  return <VerifyEmail key={token} token={token} email={params.email ?? ""} />;
}

function VerifyEmail({ token, email }: { token: string; email: string }) {
  const signedIn = useAuthStore((state) => state.user !== null);
  const started = useRef(false);
  const [status, setStatus] = useState<Status>(() =>
    token ? { kind: "verifying" } : { kind: "failed", message: "Посилання недійсне. Запроси нове" },
  );

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verifyEmailRequest(token)
      .then(() => setStatus({ kind: "done" }))
      .catch((err) =>
        setStatus({ kind: "failed", message: err instanceof Error ? err.message : "Не вдалось підтвердити" }),
      );
  }, [token]);

  // Хто вже в кабінеті, тому «увійти» не треба — повертаємо на головну апки.
  function continueNext() {
    router.replace(signedIn ? "/" : "/login");
  }

  function requestNewLetter() {
    if (signedIn) {
      router.replace("/");
      return;
    }
    router.replace({ pathname: "/confirm-email", params: { flow: "register", ...(email ? { email } : {}) } });
  }

  if (status.kind === "verifying") return <PageLoader />;

  if (status.kind === "done") {
    return (
      <AuthShell
        testID="email-confirmed-screen"
        title="Електронну пошту підтверджено!"
        subtitle="Чудово! Тепер можна увійти в акаунт."
      >
        <View style={styles.form}>
          <Button testID="email-confirmed-continue" tone="dark" fullWidth onPress={continueNext}>
            Продовжити
          </Button>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell testID="verify-email-failed" title="Не вдалось підтвердити пошту" subtitle={status.message}>
      <View style={styles.links}>
        <AuthBackLink testID="verify-email-resend" onPress={requestNewLetter}>
          Надіслати новий лист
        </AuthBackLink>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    // .login-form (32) + mt-8 кнопки (32)
    marginTop: spacing.x5 * 2,
  },
  links: {
    marginTop: spacing.x5,
  },
});
