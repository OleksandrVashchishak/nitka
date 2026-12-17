// Посилання «Прийняти запрошення» з листа партнеру (крок 4.5b): fatastudio://partner-invite/<token>
// (після кроку 0.7 — і https://fata.studio/partner-invite/<token>). Еталон —
// apps/web/src/components/partner-invite-page.tsx і styles/auth/partner-invite.scss (мобільна верстка).
// Хто не в акаунті — реєструється або входить тут же, і запрошення приймається одразу після цього.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { MIN_PASSWORD as MIN_REGISTER_PASSWORD } from "@/components/auth/onboarding";
import { GoogleIcon } from "@/icons/auth-icons";
import { BrandLogo } from "@/icons/brand-logo";
import { AppleSignInButton } from "@/components/auth/apple-sign-in-button";
import { useAuthStore, type SocialProvider } from "@/lib/auth-store";
import { SignInCancelledError, googleSignInAvailable } from "@/lib/google-sign-in";
import { acceptPartnerInvite, getPartnerInvitePreview } from "@/lib/dashboard-api";
import { queryClient } from "@/lib/query-client";
import { toast } from "@/lib/toast";
import { detectUaNameGender } from "@/lib/ua-name-case";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

const HIT_SLOP = 12;
const MIN_LOGIN_PASSWORD = 6; // як minLength входу у вебі
const HEADER_HEIGHT = 64; // .partner-invite-page__header

type Preview = Awaited<ReturnType<typeof getPartnerInvitePreview>>;
type Mode = "login" | "register";

function firstName(raw: string) {
  return raw.trim().split(/\s+/).filter(Boolean)[0] ?? "";
}

function inviteTexts(preview: Preview) {
  const invitee = firstName(preview.inviteeName ?? "");
  const inviter = firstName(preview.inviterName ?? "");
  const invitedVerb = inviter && detectUaNameGender(inviter) === "feminine" ? "запросила" : "запросив";

  let title = "Тебе кличуть!";
  if (invitee && inviter) title = `${invitee}, ${inviter} кличе!`;
  else if (inviter) title = `${inviter} кличе!`;
  else if (invitee) title = `${invitee}, тебе кличуть!`;

  const who = invitee || "Привіт";
  const subtitle = inviter
    ? `${who}, ${inviter} вас ${invitedVerb} до fata.studio для спільного планування весілля! Зареєструйтесь та заходьте у ваш спільний простір.`
    : `${who}, вас запросили до fata.studio для спільного планування весілля! Зареєструйтесь та заходьте у ваш спільний простір.`;

  return { title, subtitle };
}

export function PartnerInviteScreen() {
  const params = useLocalSearchParams<{ token?: string }>();
  const token = params.token ?? "";
  // Нове посилання поверх відкритого екрана — нове запрошення з нуля.
  return <PartnerInvite key={token} token={token} />;
}

function PartnerInvite({ token }: { token: string }) {
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const passwordRef = useRef<TextInputInstance>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("register");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const minPassword = mode === "register" ? MIN_REGISTER_PASSWORD : MIN_LOGIN_PASSWORD;
  // У вебі — required + minLength браузера; тут кнопка неактивна, доки поля не заповнені.
  const canSubmit = email.trim().length > 0 && password.length >= minPassword;

  useEffect(() => {
    let cancelled = false;
    getPartnerInvitePreview(token)
      .then((data) => {
        if (!cancelled) setPreview(data);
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
    await acceptPartnerInvite(token);
    // Тепер це інше (спільне) весілля — кешовані дані кабінету застаріли.
    await queryClient.invalidateQueries();
    toast.success("Ти в спільному кабінеті пари");
    router.replace("/");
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

  async function onSocial(provider: SocialProvider) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await useAuthStore.getState().loginWithSocial(provider, {
        name: (preview?.inviteeName || "").trim() || undefined,
      });
      await joinAfterAuth();
    } catch (err) {
      if (err instanceof SignInCancelledError) return;
      setError(err instanceof Error ? err.message : "Не вдалось увійти");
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
        const accountName = (preview?.inviteeName || "").trim() || email.trim().split("@")[0] || email.trim();
        await register({ name: accountName, email: email.trim(), password, role: "COUPLE" });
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

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  if (loading) return <PageLoader label="Перевіряємо запрошення…" />;

  const texts = preview ? inviteTexts(preview) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]} testID="partner-invite-screen">
      <View style={styles.header}>
        <BrandLogo />
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={styles.main}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x3}
      >
        <Text variant="display" color={cabinet.textStrong} accessibilityRole="header">
          {texts ? texts.title : "Запрошення"}
        </Text>
        <Text color={cabinet.textSubtle} style={styles.subtitle}>
          {texts ? texts.subtitle : "Це запрошення більше недійсне або термін його дії минув."}
        </Text>

        {error ? (
          <View style={styles.error} accessibilityRole="alert" testID="partner-invite-error">
            <Text color={cabinet.errorBoxText}>{error}</Text>
          </View>
        ) : null}

        {preview && user ? (
          <View style={styles.accept}>
            <Button
              testID="partner-invite-accept"
              tone="dark"
              fullWidth
              loading={busy}
              loadingText="Підключаємо…"
              onPress={() => void onAcceptLoggedIn()}
            >
              Прийняти запрошення
            </Button>
          </View>
        ) : null}

        {preview && !user ? (
          <View style={styles.form}>
            <Button
              size="m"
              tone="outline"
              fullWidth
              icon={<GoogleIcon />}
              disabled={busy}
              onPress={() => (googleSignInAvailable() ? void onSocial("google") : toast.info("Вхід через Google скоро зʼявиться"))}
            >
              Продовжити з Google
            </Button>
            <AppleSignInButton size="m" disabled={busy} onPress={() => void onSocial("apple")} />

            <View style={styles.or}>
              <View style={styles.orLine} />
              <Text variant="small" color={cabinet.textSubtle}>
                або
              </Text>
              <View style={styles.orLine} />
            </View>

            <View style={styles.fields}>
              <TextInput
                testID="partner-invite-email"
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
              <TextInput
                ref={passwordRef}
                testID="partner-invite-password"
                label="Пароль"
                size="l"
                shape="pill"
                placeholder="········"
                hint={mode === "register" ? "8 або більше символів" : undefined}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                textContentType={mode === "register" ? "newPassword" : "password"}
                passwordRules={mode === "register" ? `minlength: ${MIN_REGISTER_PASSWORD};` : undefined}
                returnKeyType="go"
                onSubmitEditing={() => void onAuthSubmit()}
              />
            </View>

            <View style={styles.submit}>
              <Button
                testID="partner-invite-submit"
                tone="dark"
                fullWidth
                loading={busy}
                loadingText="Зачекай…"
                disabled={!canSubmit}
                onPress={() => void onAuthSubmit()}
              >
                Продовжити
              </Button>
            </View>

            <View style={styles.switch}>
              <Text color={cabinet.textSubtle}>{mode === "register" ? "Вже є акаунт?" : "Немає акаунта?"}</Text>
              <Pressable
                accessibilityRole="button"
                hitSlop={HIT_SLOP}
                testID="partner-invite-switch"
                onPress={() => switchMode(mode === "register" ? "login" : "register")}
              >
                <Text variant="bodyStrong" color={cabinet.textStrong} style={styles.underline}>
                  {mode === "register" ? "Увійти" : "Зареєструватися"}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {!preview ? (
          <Pressable
            accessibilityRole="link"
            hitSlop={HIT_SLOP}
            style={styles.fallback}
            testID="partner-invite-home"
            onPress={() => router.replace("/")}
          >
            <Text color={brand.wine} style={styles.underline}>
              На головну
            </Text>
          </Pressable>
        ) : null}
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.cream,
  },
  header: {
    height: HEADER_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xxl,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: cabinet.line,
  },
  main: {
    flexGrow: 1,
    paddingTop: spacing.x6,
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.x7,
  },
  subtitle: {
    marginTop: spacing.xl,
  },
  error: {
    marginTop: spacing.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: cabinet.errorBoxBorder,
    borderRadius: radii.xl,
    backgroundColor: cabinet.errorBox,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  accept: {
    marginTop: spacing.x6,
  },
  form: {
    marginTop: spacing.x5,
  },
  or: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginVertical: spacing.x3,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: cabinet.line,
  },
  fields: {
    gap: spacing.xl,
  },
  submit: {
    // mt-6
    marginTop: spacing.x3,
  },
  switch: {
    marginTop: spacing.xxl,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.xs,
  },
  underline: {
    textDecorationLine: "underline",
  },
  fallback: {
    marginTop: spacing.x3,
  },
});
