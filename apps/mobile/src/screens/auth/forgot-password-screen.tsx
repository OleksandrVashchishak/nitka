// «Забули пароль?» (крок 2.1). Еталон — apps/web/src/components/forgot-password-form.tsx.
// Посилання з листа (новий пароль) відкриває екран `reset-password` (крок 4.5a).
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { AuthCard, AuthShell } from "@/components/auth/auth-shell";
import { forgotPasswordRequest } from "@/lib/auth-api";
import { toast } from "@/lib/toast";
import { Button } from "@/ui/button";
import { TextInput } from "@/ui/text-input";

export function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [loading, setLoading] = useState(false);
  // У вебі — required браузера; тут кнопка неактивна, доки поле порожнє (як на вході).
  const canSubmit = email.trim().length > 0;

  async function onSubmit() {
    if (!canSubmit || loading) return;
    setLoading(true);
    try {
      await forgotPasswordRequest(email);
      router.push({ pathname: "/confirm-email", params: { email: email.trim(), flow: "forgot" } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не вдалось надіслати інструкції");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      onBack={() => router.back()}
      backTestID="forgot-back"
      title="Відновіть свій пароль"
      subtitle="Введіть електронну пошту, яку ви використовуєте для входу. Ми надішлемо вам інструкції для створення нового пароля."
      actions={
        <Button
          testID="forgot-submit"
          tone="ink"
          fullWidth
          loading={loading}
          loadingText="Надсилаємо…"
          disabled={!canSubmit}
          onPress={() => void onSubmit()}
        >
          Надіслати інструкції
        </Button>
      }
    >
      <AuthCard>
        <TextInput
          testID="forgot-email"
          label="Електронна пошта"
          placeholder="name@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={() => void onSubmit()}
        />
      </AuthCard>
    </AuthShell>
  );
}
