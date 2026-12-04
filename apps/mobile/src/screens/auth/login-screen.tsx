// Вхід (крок 1.3). Еталон — apps/web/src/components/login-form.tsx і
// styles/auth/login.scss (мобільна колонка; права половина з фото на мобілці прихована).
import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

import { AuthShell } from "@/components/auth/auth-shell";
import { EyeIcon, EyeOffIcon, GoogleIcon } from "@/icons/auth-icons";
import { EmailNotVerifiedError, resendVerificationRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { getErrorMessage, toast } from "@/lib/toast";
import { brand, cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;
const MIN_PASSWORD = 6; // як minLength у вебі
const DIVIDER_WIDTH = 32; // .login-or::before/after

export function LoginScreen() {
  const login = useAuthStore((state) => state.login);
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // У вебі — required + minLength браузера; тут кнопка неактивна, доки поля не заповнені.
  const canSubmit = email.trim().length > 0 && password.length >= MIN_PASSWORD;

  async function onSubmit() {
    const trimmed = email.trim();
    if (!canSubmit) return;
    setLoading(true);
    try {
      await login(trimmed, password);
      // Перехід у кабінет робить guard у src/app/_layout.tsx, щойно з'являється user.
    } catch (err) {
      if (err instanceof EmailNotVerifiedError) {
        // У вебі перехід чекає на лист; тут лист іде фоном (помилки й так ігноруються),
        // а екран відкривається одразу — відправка SMTP може тривати десятки секунд.
        void resendVerificationRequest(trimmed).catch(() => undefined);
        router.push({ pathname: "/confirm-email", params: { flow: "register", email: trimmed } });
        return;
      }
      toast.error(getErrorMessage(err, "Не вдалось увійти"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Вітаємо з поверненням" subtitle="Увійдіть, щоб продовжити планування вашого ідеального дня">
      <View style={styles.form}>
        <TextInput
          testID="login-email"
          label="Електронна пошта"
          size="l"
          shape="pill"
          placeholder="name@example.com"
          value={email}
          onChangeText={setEmail}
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
            size="l"
            shape="pill"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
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
            <Text variant="captionMedium" color={brand.blaze} style={styles.underline}>
              Забули пароль?
            </Text>
          </Pressable>
        </View>

        <View style={styles.submit}>
          <Button
            testID="login-submit"
            tone="dark"
            fullWidth
            loading={loading}
            loadingText="Входимо…"
            disabled={!canSubmit}
            onPress={() => void onSubmit()}
          >
            Увійти
          </Button>
        </View>

        <View style={styles.or}>
          <View style={styles.orLine} />
          <Text variant="small" color={cabinet.textSubtle}>
            або
          </Text>
          <View style={styles.orLine} />
        </View>

        <View style={styles.google}>
        <Button
          tone="outline"
          fullWidth
          icon={<GoogleIcon />}
          onPress={() => toast.info("Вхід через Google скоро зʼявиться")}
        >
          Google
        </Button>
        </View>
      </View>

      <View style={styles.foot}>
        <Text color={cabinet.textStrong} style={styles.footText}>
          Ще не маєте облікового запису?
        </Text>
        <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} testID="login-register" onPress={() => router.push("/register")}>
          <Text variant="bodyStrong" color={brand.wine} style={styles.underline}>
            Зареєструватися
          </Text>
        </Pressable>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: spacing.x5,
    gap: spacing.xl,
  },
  forgot: {
    alignSelf: "flex-end",
    marginTop: spacing.xl,
  },
  underline: {
    textDecorationLine: "underline",
  },
  submit: {
    marginTop: spacing.xl, // + gap 16 = mt-8 (32) у вебі
  },
  or: {
    marginTop: spacing.xs, // + gap 16 = 20 (.login-or)
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  orLine: {
    width: DIVIDER_WIDTH,
    height: StyleSheet.hairlineWidth,
    backgroundColor: cabinet.divider,
  },
  google: {
    marginTop: spacing.xs, // + gap 16 = mt-5 (20) у вебі
  },
  foot: {
    marginTop: "auto",
    paddingTop: spacing.x5,
    alignItems: "center",
    gap: spacing.xxs,
  },
  footText: {
    textAlign: "center",
  },
});
