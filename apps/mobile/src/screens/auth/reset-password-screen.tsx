// Посилання з листа «Відновлення пароля» (крок 4.5a): fatastudio://reset-password?token=…
// (після кроку 0.7 — і https://fata.studio/reset-password). Еталон — apps/web/src/components/reset-password-form.tsx.
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { passwordError } from "@/components/auth/auth-form";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { MIN_PASSWORD } from "@/components/auth/onboarding";
import { resetPasswordRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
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
  // Кнопка завжди активна: що не так, показуємо під полем.
  const [error, setError] = useState<string | null>(null);

  // Хто вже в кабінеті (посилання відкрили на телефоні з активною сесією), той іде на головну.
  function toLogin() {
    router.replace(signedIn ? "/" : "/login");
  }

  function toForgotPassword() {
    router.replace(signedIn ? "/" : "/forgot-password");
  }

  async function onSubmit() {
    if (loading) return;
    const problem = passwordError(password, MIN_PASSWORD);
    setError(problem);
    if (problem) {
      haptics.error();
      return;
    }
    setLoading(true);
    try {
      await resetPasswordRequest({ token, password });
      toast.success("Пароль змінено — можна увійти");
      toLogin();
    } catch (err) {
      haptics.error();
      setError(err instanceof Error ? err.message : "Не змінено пароль");
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthShell
        testID="reset-password-invalid"
        onBack={toLogin}
        backTestID="reset-password-back"
        title="Посилання недійсне"
        subtitle="Запросіть нове посилання для відновлення пароля."
        actions={
        <Button testID="reset-password-forgot" tone="ink" fullWidth onPress={toForgotPassword}>
          Відновити пароль
        </Button>
      }
    />
  );
}

return (
  <AuthShell
    testID="reset-password-screen"
    onBack={toLogin}
    backTestID="reset-password-back"
    title="Створіть новий пароль"
    subtitle="Придумайте новий пароль для входу в fata.studio."
    actions={
        <Button
          testID="reset-password-submit"
          tone="ink"
          fullWidth
          loading={loading}
          loadingText="Зберігаємо…"
          onPress={() => void onSubmit()}
        >
          Змінити пароль
        </Button>
      }
    >
      <AuthCard>
        <TextInput
          testID="reset-password-input"
          label="Новий пароль"
          placeholder="········"
          hint={error ?? "8 або більше символів"}
          invalid={Boolean(error)}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(null);
          }}
          autoFocus
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          passwordRules={`minlength: ${MIN_PASSWORD};`}
          returnKeyType="go"
          onSubmitEditing={() => void onSubmit()}
        />
      </AuthCard>
    </AuthShell>
  );
}
