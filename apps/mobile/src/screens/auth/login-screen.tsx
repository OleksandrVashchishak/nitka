// Вхід (крок 1.3). Логіка — як apps/web/src/components/login-form.tsx, вигляд — у стилі кабінету
// апки (AuthShell): форма в білій картці, поля з сірою заливкою, головна кнопка ink.
import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

import { hasErrors, loginErrors, withoutError, type FieldErrors } from "@/components/auth/auth-form";
import { AuthCard, AuthDivider, AuthFormError, AuthShell } from "@/components/auth/auth-shell";
import { EyeIcon, EyeOffIcon, GoogleIcon } from "@/icons/auth-icons";
import { AppleSignInButton } from "@/components/auth/apple-sign-in-button";
import { useAuthStore, type SocialProvider } from "@/lib/auth-store";
import { SignInCancelledError, googleSignInAvailable } from "@/lib/google-sign-in";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { useWelcomeStore } from "@/lib/welcome-store";
import { haptics } from "@/lib/haptics";
import { getErrorMessage, toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;
const MIN_PASSWORD = 6; // як minLength у вебі

export function LoginScreen() {
  const fromWelcome = useWelcomeStore((state) => !state.seen);
  const login = useAuthStore((state) => state.login);
  const loginWithSocial = useAuthStore((state) => state.loginWithSocial);
  const [googleLoading, setGoogleLoading] = useState(false);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // Кнопка завжди активна: що не так, показуємо під полем, а відповідь сервера — у картці.
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit() {
    if (loading) return;
    const trimmed = email.trim();
    const problems = loginErrors({ email, password }, MIN_PASSWORD);
    setErrors(problems);
    setFormError(null);
    if (hasErrors(problems)) {
      haptics.error();
      (problems.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setLoading(true);
    try {
      await login(trimmed, password);
      // Перехід у кабінет робить guard у src/app/_layout.tsx, щойно з'являється user.
    } catch (err) {
      haptics.error();
      setFormError(getErrorMessage(err, "Не вдалось увійти"));
    } finally {
      setLoading(false);
    }
  }

  async function onSocial(provider: SocialProvider) {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    setFormError(null);
    try {
      await loginWithSocial(provider, {
        // Новий акаунт без весілля — в онбординг (root-guard відкриє реєстрацію з першого кроку).
        beforeSession: (created) => {
          if (created) useOnboardingStore.getState().startForNewAccount();
        },
      });
    } catch (err) {
      if (err instanceof SignInCancelledError) return;
      haptics.error();
      setFormError(getErrorMessage(err, "Не вдалось увійти"));
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthShell
      // Поки вітальний екран доступний, вхід відкрито з нього — стрілка назад; інакше вхід стартовий — лого.
      onBack={fromWelcome ? () => router.back() : undefined}
      title="Вітаємо з поверненням"
      subtitle="Увійдіть, щоб продовжити планування вашого ідеального дня"
      actions={
        <>
          <Button
            testID="login-submit"
            tone="ink"
            fullWidth
            loading={loading}
            loadingText="Входимо…"
            onPress={() => void onSubmit()}
          >
            Увійти
          </Button>
          <View style={styles.foot}>
            <Text color={cabinet.textMuted}>Ще не маєте акаунта?</Text>
            <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} testID="login-register" onPress={() => router.push("/register")}>
              <Text variant="link" color={cabinet.link}>
                Зареєструватися
              </Text>
            </Pressable>
          </View>
        </>
      }
    >
      <AuthCard>
        <TextInput
          ref={emailRef}
          testID="login-email"
          label="Електронна пошта"
          placeholder="name@example.com"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((prev) => withoutError(prev, "email"));
          }}
          invalid={Boolean(errors.email)}
          hint={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <View>
          <TextInput
            ref={passwordRef}
            testID="login-password"
            label="Пароль"
            placeholder="••••••••"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setErrors((prev) => withoutError(prev, "password"));
            }}
            invalid={Boolean(errors.password)}
            hint={errors.password}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void onSubmit()}
            endAdornment={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Сховати пароль" : "Показати пароль"}
                accessibilityState={{ selected: showPassword }}
                hitSlop={HIT_SLOP}
                onPress={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </Pressable>
            }
          />
          <Pressable
            accessibilityRole="link"
            hitSlop={HIT_SLOP}
            style={styles.forgot}
            testID="login-forgot"
            onPress={() => router.push({ pathname: "/forgot-password", params: { email: email.trim() } })}
          >
            <Text variant="linkS" color={cabinet.link}>
              Забули пароль?
            </Text>
          </Pressable>
        </View>

        <AuthFormError message={formError} />

        <AuthDivider />

        <Button
          testID="login-google"
          tone="soft"
          fullWidth
          icon={<GoogleIcon />}
          loading={googleLoading}
          loadingText="Входимо…"
          onPress={() => (googleSignInAvailable() ? void onSocial("google") : toast.info("Вхід через Google скоро зʼявиться"))}
        >
          Продовжити з Google
        </Button>
        <AppleSignInButton disabled={loading || googleLoading} onPress={() => void onSocial("apple")} />
      </AuthCard>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  forgot: {
    alignSelf: "flex-end",
    marginTop: spacing.lg,
  },
  foot: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: spacing.xs,
    rowGap: spacing.xxs,
  },
});
