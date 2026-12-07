// Посилання «Відкрити запрошення» з листа «Запрошення до плану дня» (крок 4.5c):
// fatastudio://day-plan/invite/<token> (після кроку 0.7 — і https://fata.studio/day-plan/invite/<token>).
// Еталон — apps/web/src/components/day-plan/day-plan-invite-page.tsx. Хто не в акаунті — входить або
// реєструється тут же; прийняте запрошення веде на спільний план дня.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuthStore } from "@/lib/auth-store";
import { acceptDayPlanInvite, fetchDayPlanInvitePreview, type DayPlanInvitePreview } from "@/lib/day-plan-share-api";
import { toast } from "@/lib/toast";
import { brand, cabinet, families, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

const HIT_SLOP = 12;

type Mode = "login" | "register";

export function DayPlanInviteScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = params.token ?? "";
  // Нове посилання поверх відкритого екрана — нове запрошення з нуля.
  return <DayPlanInvite key={token} token={token} />;
}

function DayPlanInvite({ token }: { token: string }) {
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DayPlanInvitePreview | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // У вебі — required браузера; тут кнопка неактивна, доки пошта чи пароль порожні.
  const canSubmit = email.trim().length > 0 && password.length > 0;

  useEffect(() => {
    let cancelled = false;
    fetchDayPlanInvitePreview(token)
      .then((data) => {
        if (cancelled) return;
        setPreview(data);
        setEmail(data.email);
        setName(data.name);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Запрошення недійсне");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function joinAfterAuth() {
    const result = await acceptDayPlanInvite(token);
    toast.success("Готово", "Доступ до плану дня відкрито");
    // result.path у вебі — /day-plan/shared/<shareToken>; той самий маршрут апки
    router.replace({ pathname: "/day-plan/shared/[token]", params: { token: result.shareToken } });
  }

  async function onAcceptLoggedIn() {
    setBusy(true);
    setError(null);
    try {
      await joinAfterAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалось прийняти");
    } finally {
      setBusy(false);
    }
  }

  async function onAuthSubmit() {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "register") {
        await register({ name: name.trim() || email.trim(), email: email.trim(), password, role: "COUPLE" });
      } else {
        await login(email.trim(), password);
      }
      await joinAfterAuth();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалось увійти");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <PageLoader label="Перевіряємо запрошення…" />;

  const accessLabel = preview?.access === "EDIT" ? "редагувати" : "переглядати";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]} testID="day-plan-invite-screen">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.main}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x3}
      >
        <Text variant="inviteEyebrow" color={brand.sageDeep} style={styles.uppercase}>
          Запрошення до плану дня
        </Text>

        {error && !preview ? (
          <View testID="day-plan-invite-invalid">
            <Text variant="inviteTitle" accessibilityRole="header" style={styles.title}>
              Запрошення недійсне
            </Text>
            <Text color={cabinet.inviteText} style={styles.lead}>
              {error}
            </Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={HIT_SLOP}
              style={styles.home}
              onPress={() => router.replace("/")}
              testID="day-plan-invite-home"
            >
              <Text style={styles.underline}>На головну</Text>
            </Pressable>
          </View>
        ) : null}

        {preview ? (
          <>
            <Text variant="inviteTitle" accessibilityRole="header" style={styles.title}>
              {preview.coupleName}
            </Text>
            <Text color={cabinet.inviteText} style={styles.lead}>
              Тебе запросили {accessLabel} план весільного дня.
              {preview.accepted ? " Запрошення вже прийнято." : null}
            </Text>

            {error ? (
              <Text
                variant="small"
                color={cabinet.errorBoxText}
                accessibilityRole="alert"
                style={styles.error}
                testID="day-plan-invite-error"
              >
                {error}
              </Text>
            ) : null}

            {user ? (
              <View style={styles.accept}>
                <Text variant="small" color={cabinet.inviteHint}>
                  Увійшов як {user.email}. Для прийняття потрібен email{" "}
                  <Text variant="small" color={cabinet.inviteHint} style={styles.strong}>
                    {preview.email}
                  </Text>
                  .
                </Text>
                <Button
                  tone="ink"
                  size="l"
                  fullWidth
                  loading={busy}
                  testID="day-plan-invite-accept"
                  onPress={() => void onAcceptLoggedIn()}
                >
                  {preview.accepted ? "Відкрити план дня" : "Прийняти запрошення"}
                </Button>
              </View>
            ) : (
              <View style={styles.form}>
                <View style={styles.modes}>
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mode === "login" }}
                    hitSlop={HIT_SLOP}
                    onPress={() => setMode("login")}
                    testID="day-plan-invite-mode-login"
                  >
                    <Text
                      variant={mode === "login" ? "bodyStrong" : "body"}
                      style={mode === "login" ? null : styles.inactive}
                    >
                      Увійти
                    </Text>
                  </Pressable>
                  <Text accessible={false}>·</Text>
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mode === "register" }}
                    hitSlop={HIT_SLOP}
                    onPress={() => setMode("register")}
                    testID="day-plan-invite-mode-register"
                  >
                    <Text
                      variant={mode === "register" ? "bodyStrong" : "body"}
                      style={mode === "register" ? null : styles.inactive}
                    >
                      Зареєструватись
                    </Text>
                  </Pressable>
                </View>

                {mode === "register" ? (
                  <TextInput
                    testID="day-plan-invite-name"
                    label="Імʼя"
                    size="m"
                    value={name}
                    onChangeText={setName}
                    autoComplete="name"
                    textContentType="name"
                    returnKeyType="next"
                    submitBehavior="submit"
                    onSubmitEditing={() => emailRef.current?.focus()}
                  />
                ) : null}

                <TextInput
                  ref={emailRef}
                  testID="day-plan-invite-email"
                  label="Email"
                  size="m"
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
                <TextInput
                  ref={passwordRef}
                  testID="day-plan-invite-password"
                  label="Пароль"
                  size="m"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  textContentType={mode === "register" ? "newPassword" : "password"}
                  returnKeyType="go"
                  onSubmitEditing={() => void onAuthSubmit()}
                />

                <Button
                  tone="ink"
                  size="l"
                  fullWidth
                  loading={busy}
                  loadingText="Обробляємо…"
                  disabled={!canSubmit}
                  testID="day-plan-invite-submit"
                  onPress={() => void onAuthSubmit()}
                >
                  {mode === "register" ? "Створити акаунт і прийняти" : "Увійти і прийняти"}
                </Button>
              </View>
            )}
          </>
        ) : null}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  // max-w-lg px-5 py-12
  main: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.x7,
  },
  uppercase: {
    textTransform: "uppercase",
  },
  title: {
    marginTop: spacing.lg,
  },
  lead: {
    marginTop: spacing.lg,
  },
  error: {
    marginTop: spacing.xl,
  },
  accept: {
    marginTop: spacing.x5,
    gap: spacing.lg,
  },
  // <strong>: жирне накреслення шрифту, а не fontWeight (Android не підбирає його для кастомних шрифтів)
  strong: {
    fontFamily: families.sansBold,
  },
  form: {
    marginTop: spacing.x5,
    gap: spacing.xl,
  },
  modes: {
    flexDirection: "row",
    gap: spacing.md,
  },
  inactive: {
    opacity: 0.6,
  },
  home: {
    alignSelf: "flex-start",
    marginTop: spacing.x3,
  },
  underline: {
    textDecorationLine: "underline",
  },
});
