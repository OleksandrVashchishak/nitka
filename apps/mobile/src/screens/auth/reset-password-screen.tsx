// Посилання з листа «Відновлення пароля» (крок 4.5a): fatastudio://reset-password?token=…
// (після кроку 0.7 — і https://fata.studio/reset-password). Еталон — apps/web/src/components/reset-password-form.tsx.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthBackLink, AuthShell } from "@/components/auth/auth-shell";
import { MIN_PASSWORD } from "@/components/auth/onboarding";
import { resetPasswordRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { toast } from "@/lib/toast";
import { spacing } from "@/theme";
import { Button } from "@/ui/button";
import { TextInput } from "@/ui/text-input";

export function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = params.token ?? "";
  // Нове посилання поверх відкритого екрана — нова форма (порожнє поле, свіжий токен).
  return <ResetPassword key={token} token={token} />;
}

function ResetPassword({ token }: { token: string }) {
  const signedIn = useAuthStore((state) => state.user !== null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  // У вебі — required + minLength браузера; тут кнопка неактивна, доки пароль закороткий.
  const canSubmit = password.length >= MIN_PASSWORD;

  // Хто вже в кабінеті (посилання відкрили на телефоні з активною сесією), той іде на головну.
  function toLogin() {
    router.replace(signedIn ? "/" : "/login");
  }

  function toForgotPassword() {
    router.replace(signedIn ? "/" : "/forgot-password");
  }

  async function onSubmit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    try {
      await resetPasswordRequest({ token, password });
      toast.success("Пароль змінено", "Тепер можна увійти");
      toLogin();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не змінено пароль");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthShell
        testID="reset-password-invalid"
        title="Посилання недійсне"
        subtitle="Запросіть нове посилання для відновлення пароля."
      >
        <View style={styles.links}>
          <AuthBackLink testID="reset-password-forgot" onPress={toForgotPassword}>
            Відновити пароль
          </AuthBackLink>
        </View>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      testID="reset-password-screen"
      title="Створіть новий пароль"
      subtitle="Придумайте новий пароль для входу в fata.studio."
    >
      <View style={styles.form}>
        <TextInput
          testID="reset-password-input"
          label="Новий пароль"
          size="l"
          shape="pill"
          placeholder="········"
          hint="8 або більше символів"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={`minlength: ${MIN_PASSWORD};`}
          returnKeyType="go"
          onSubmitEditing={() => void onSubmit()}
        />

        <View style={styles.submit}>
          <Button
            testID="reset-password-submit"
            tone="dark"
            fullWidth
            loading={loading}
            loadingText="Зберігаємо…"
            disabled={!canSubmit}
            onPress={() => void onSubmit()}
          >
            Змінити пароль
          </Button>
        </View>

        <AuthBackLink testID="reset-password-back" onPress={toLogin}>
          Повернутися до входу
        </AuthBackLink>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.x5,
  },
  submit: {
    // mt-8 кнопки
    marginTop: spacing.x5,
  },
  links: {
    marginTop: spacing.x5,
  },
});
