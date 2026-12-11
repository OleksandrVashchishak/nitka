// «Перевірте пошту» після «Забули пароль?» (крок 2.1, еталон — apps/web/src/components/confirm-email-form.tsx).
// Підтвердження пошти при реєстрації в апці немає (рішення 2026-12-11), тож екран лише для листа
// з посиланням на новий пароль; саме посилання відкриває екран `reset-password` (крок 4.5a).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { AuthBackLink, AuthShell } from "@/components/auth/auth-shell";
import { ResendIcon } from "@/icons/auth-icons";
import { forgotPasswordRequest } from "@/lib/auth-api";
import { toast } from "@/lib/toast";
import { brand } from "@/theme";
import { Button } from "@/ui/button";

const RESEND_COOLDOWN_MS = 30_000;

export function ConfirmEmailScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = (params.email ?? "").trim();
  const [loading, setLoading] = useState(false);
  const [lastSentAt, setLastSentAt] = useState(() => Date.now());

  async function resend() {
    const wait = RESEND_COOLDOWN_MS - (Date.now() - lastSentAt);
    if (wait > 0) {
      toast.info(`Зачекайте ще ${Math.ceil(wait / 1000)} с перед повторним надсиланням`);
      return;
    }
    setLoading(true);
    try {
      await forgotPasswordRequest(email);
      setLastSentAt(Date.now());
      toast.success("Лист надіслано повторно");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалось надіслати");
    } finally {
      setLoading(false);
    }
  }

  // Під цим екраном лежить «Забули пароль?» з уже введеною поштою.
  function changeEmail() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/forgot-password", params: { email } });
  }

  const recipient = email ? `на ${email}` : "на вашу пошту";

  return (
    <AuthShell
      testID="confirm-email-screen"
      onBack={changeEmail}
      title="Перевірте пошту"
      subtitle={`Ми надіслали лист ${recipient}. Перейдіть за посиланням у листі, щоб створити новий пароль. Не бачите листа? Перевірте папку «Спам».`}
      actions={
        <>
          <Button
            testID="confirm-resend"
            tone="ink"
            fullWidth
            loading={loading}
            loadingText="Надсилаємо…"
            icon={<ResendIcon color={brand.lime} />}
            onPress={() => void resend()}
          >
            Надіслати лист повторно
          </Button>
          <AuthBackLink testID="confirm-change-email" onPress={changeEmail}>
            Змінити електронну пошту
          </AuthBackLink>
        </>
      }
    />
  );
}
