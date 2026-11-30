// Вхід (крок 1.3). Еталон — apps/web/src/components/login-form.tsx і
// styles/auth/login.scss (мобільна колонка; права половина з фото на мобілці прихована).
import { useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { EyeIcon, EyeOffIcon, GoogleIcon } from "@/icons/auth-icons";
import { BrandLogo } from "@/icons/brand-logo";
import { EmailNotVerifiedError, resendVerificationRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { getSiteUrl } from "@/lib/site";
import { getErrorMessage, toast } from "@/lib/toast";
import { brand, cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

const HIT_SLOP = 12;
const MIN_PASSWORD = 6; // як minLength у вебі
const DIVIDER_WIDTH = 32; // .login-or::before/after

/** Реєстрація й відновлення пароля в апці — крок 2.1; до того відкриваємо сайт. */
function openSite(path: string) {
  void Linking.openURL(`${getSiteUrl()}${path}`);
}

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
        await resendVerificationRequest(trimmed).catch(() => undefined);
        // У вебі тут /confirm-email; екран у апці — крок 2.1.
        toast.info("Підтвердь email", `Ми надіслали лист на ${trimmed}`);
        return;
      }
      toast.error(getErrorMessage(err, "Не вдалось увійти"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x3}
      >
        <BrandLogo />

        <Text variant="display" color={cabinet.textStrong} style={styles.title} accessibilityRole="header">
          Вітаємо з поверненням
        </Text>
        <Text color={cabinet.textSubtle} style={styles.subtitle}>
          Увійдіть, щоб продовжити планування вашого ідеального дня
        </Text>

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
              onPress={() => openSite("/forgot-password")}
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
          <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} onPress={() => openSite("/register")}>
            <Text variant="bodyStrong" color={brand.wine} style={styles.underline}>
              Зареєструватися
            </Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.x3,
    paddingTop: spacing.x3,
    paddingBottom: spacing.x4,
  },
  title: {
    marginTop: spacing.x6,
  },
  subtitle: {
    marginTop: spacing.xl,
  },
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
