// «Підтвердіть свою електронну пошту» (крок 2.1). Еталон — apps/web/src/components/confirm-email-form.tsx.
// Два сценарії: flow=forgot (після «Забули пароль?») і flow=register (вхід з непідтвердженою
// поштою). Посилання з листа в першій версії відкриває сайт (PLAN.md, 2.1 / 4.5).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthBackLink, AuthShell } from "@/components/auth/auth-shell";
import { ResendIcon } from "@/icons/auth-icons";
import { forgotPasswordRequest, resendVerificationRequest } from "@/lib/auth-api";
import { toast } from "@/lib/toast";
import { spacing } from "@/theme";
import { Button } from "@/ui/button";

const RESEND_COOLDOWN_MS = 30_000;

export function ConfirmEmailScreen() {
  const params = useLocalSearchParams<{ email?: string; flow?: string }>();
  const email = (params.email ?? "").trim();
  const flow = params.flow || "forgot";
  const [loading, setLoading] = useState(false);
  const [lastSentAt, setLastSentAt] = useState(() => Date.now());

  async function resend() {
    const wait = RESEND_COOLDOWN_MS - (Date.now() - lastSentAt);
    if (wait > 0) {
      toast.info(`Зачекай ще ${Math.ceil(wait / 1000)} сек перед повторним надсиланням`);
      return;
    }
    setLoading(true);
    try {
      if (flow === "forgot") await forgotPasswordRequest(email);
      else await resendVerificationRequest(email);
      setLastSentAt(Date.now());
      toast.success("Лист надіслано повторно");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалось надіслати");
    } finally {
      setLoading(false);
    }
  }

  function changeEmail() {
    if (flow === "register") {
      router.replace("/register");
      return;
    }
    // Під цим екраном лежить «Забули пароль?» з уже введеною поштою.
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: "/forgot-password", params: { email } });
  }

  return (
    <AuthShell
      testID="confirm-email-screen"
      title="Підтвердіть свою електронну пошту"
      subtitle="Ми надіслали лист із посиланням для підтвердження на вашу електронну пошту. Перейдіть за посиланням у листі, щоб продовжити. Не бачите листа? Перевірте папку «Спам»."
    >
      <View style={styles.form}>
        <Button
          testID="confirm-resend"
          tone="dark"
          fullWidth
          loading={loading}
          loadingText="Надсилаємо…"
          icon={<ResendIcon />}
          onPress={() => void resend()}
        >
          Надіслати лист повторно
        </Button>

        <AuthBackLink testID="confirm-change-email" onPress={changeEmail}>
          Змінити електронну пошту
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
});
