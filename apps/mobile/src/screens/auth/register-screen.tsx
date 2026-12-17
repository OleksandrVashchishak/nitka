// Реєстрація з онбордингом (крок 2.1). Еталон — apps/web/src/components/register-form.tsx
// (мобільний вигляд, 375). Екрани: 1 «Початок» → 2 «Основне» → 2.1 акаунт → 2.2 деталі
// весілля → 3 «Усе готово!». Відповіді зберігаються в чернетці (src/lib/onboarding-store.ts),
// тож онбординг переживає перезапуск апки. Після створення акаунта сесія вже є, але
// `active` тримає користувача тут, доки він не натисне «Розпочати» (root-guard).
// Логіка й тексти помилок — components/auth/onboarding.ts (тести поруч).
// Вигляд — у стилі кабінету апки (як вхід): сірий фон з сяйвом, форми в білих картках, поля з заливкою.
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BackHandler, StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  DEFAULT_PLANNING_STAGE,
  GUEST_BANDS,
  isPlanningStage,
  MIN_PASSWORD,
  NAME_MAX,
  normalizeWeddingDate,
  partnerNames,
  PLANNING_OPTIONS,
  REFERRAL_OPTIONS,
  resumeScreen,
  visualStep,
  weddingPayload,
  type PlanningStage,
} from "@/components/auth/onboarding";
import {
  basicsErrors,
  detailsErrors,
  emailError,
  hasErrors,
  passwordError,
  withoutError,
  type AuthField,
  type FieldErrors,
} from "@/components/auth/auth-form";
import { AUTH_BAR_HEIGHT, AuthBar } from "@/components/auth/auth-shell";
import { CityField, FieldError, OnboardingChip, OnboardingStepper } from "@/components/auth/onboarding-ui";
import { GoogleIcon } from "@/icons/auth-icons";
import { BackIcon } from "@/icons/cabinet-icons";
import { checkEmailAvailable } from "@/lib/auth-api";
import { AppleSignInButton } from "@/components/auth/apple-sign-in-button";
import { useAuthStore, type SocialProvider } from "@/lib/auth-store";
import { SignInCancelledError, googleSignInAvailable } from "@/lib/google-sign-in";
import { upsertWedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import type { OnboardingScreen } from "@/lib/onboarding-draft";
import { useOnboardingStore } from "@/lib/onboarding-store";
import { getErrorMessage, toast } from "@/lib/toast";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { DateInput } from "@/ui/date-input";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";

const DONE_IMAGE_RATIO = 499 / 466; // aspect-[499/466]
const HIT_SLOP = 12;
const HEADER_HEIGHT = 56; // як шапка AuthShell
const BACK_SIZE = 40; // .cabinet-back-button, як у BackTitle
const doneImage = require("../../../assets/images/onboarding-done.jpg");

export function RegisterScreen() {
  const register = useAuthStore((state) => state.register);
  const loginWithSocial = useAuthStore((state) => state.loginWithSocial);
  const [googleLoading, setGoogleLoading] = useState(false);
  const signedIn = useAuthStore((state) => state.user !== null);
  const saveDraft = useOnboardingStore((state) => state.save);
  const setActive = useOnboardingStore((state) => state.setActive);
  const clearDraft = useOnboardingStore((state) => state.clear);

  // Чернетку вже прочитано під splash (src/app/_layout.tsx), тож стан ініціалізуємо одразу.
  const [initial] = useState(() => useOnboardingStore.getState().draft);
  const [screen, setScreen] = useState<OnboardingScreen>(() => (initial ? resumeScreen(initial, signedIn) : 1));
  const [planningStage, setPlanningStage] = useState<PlanningStage>(() =>
    initial && isPlanningStage(initial.planningStage) ? initial.planningStage : DEFAULT_PLANNING_STAGE,
  );
  const [firstName, setFirstName] = useState(initial?.firstName ?? "");
  const [partnerFirstName, setPartnerFirstName] = useState(initial?.partnerFirstName ?? "");
  const [date, setDate] = useState(() => normalizeWeddingDate(initial?.date ?? ""));
  const [dateUndecided, setDateUndecided] = useState(initial?.dateUndecided ?? false);
  const [city, setCity] = useState(initial?.city ?? "");
  const [cityUndecided, setCityUndecided] = useState(initial?.cityUndecided ?? false);
  const [guestBand, setGuestBand] = useState(initial?.guestBand ?? "");
  const [referral, setReferral] = useState(initial?.referral ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Помилки полів — під самими полями; кнопки кроку завжди активні.
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);

  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  const firstNameRef = useRef<TextInputInstance>(null);
  const partnerRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const answers = { planningStage, firstName, partnerFirstName, date, dateUndecided, city, cityUndecided, guestBand };

  function persistDraft(nextScreen: OnboardingScreen, accountSaved = false) {
    saveDraft({ ...answers, referral, screen: nextScreen, accountSaved });
  }

  function go(next: OnboardingScreen) {
    setError(null);
    setFieldErrors({});
    setScreen(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function fail(message: string) {
    haptics.error();
    toast.error(message);
  }

  /** Показати помилки під полями; true — є що виправити. */
  function showFieldErrors(problems: FieldErrors) {
    setFieldErrors(problems);
    if (!hasErrors(problems)) return false;
    haptics.error();
    return true;
  }

  function clearFieldError(field: AuthField) {
    setFieldErrors((prev) => withoutError(prev, field));
  }

  // Помилка сервера внизу форми — прокручуємо до неї, інакше її не видно під закріпленим низом.
  useEffect(() => {
    if (error) scrollRef.current?.scrollToEnd({ animated: true });
  }, [error]);

  function goNext() {
    if (screen === 2) {
      const problems = basicsErrors(answers);
      if (showFieldErrors(problems)) {
        if (problems.firstName) firstNameRef.current?.focus();
        else if (problems.partnerFirstName) partnerRef.current?.focus();
        return;
      }
      if (useAuthStore.getState().user) {
        // Акаунт уже є (Google на екрані входу) — крок акаунта пропускаємо.
        void createAccountAndContinue();
        return;
      }
      persistDraft("2.1");
      go("2.1");
      return;
    }
    if (screen === 1) {
      persistDraft(2);
      go(2);
    }
  }

  async function createAccountAndContinue() {
    const alreadySignedIn = Boolean(useAuthStore.getState().user);
    if (!alreadySignedIn) {
      const emailProblem = emailError(email);
      const passwordProblem = passwordError(password, MIN_PASSWORD);
      const problems: FieldErrors = {
        ...(emailProblem ? { email: emailProblem } : {}),
        ...(passwordProblem ? { password: passwordProblem } : {}),
      };
      if (showFieldErrors(problems)) {
        (problems.email ? emailRef : passwordRef).current?.focus();
        return;
      }
      setCheckingEmail(true);
      try {
        const result = await checkEmailAvailable(email);
        if (!result.available) {
          showFieldErrors({ email: "Ця пошта вже зареєстрована. Увійдіть або вкажіть іншу" });
          emailRef.current?.focus();
          return;
        }
      } catch (err) {
        const message = getErrorMessage(err, "Не вдалось перевірити email");
        setError(message);
        fail(message);
        return;
      } finally {
        setCheckingEmail(false);
      }
    }

    setError(null);
    setLoading(true);
    // Сесія з'явиться посеред онбордингу — не пускаємо в кабінет до «Розпочати».
    setActive(true);
    try {
      persistDraft("2.1");
      if (!useAuthStore.getState().user) {
        const names = partnerNames(answers);
        await register(
          { name: `${names.partnerOneName} і ${names.partnerTwoName}`, email: email.trim(), password, role: "COUPLE" },
          { silent: true },
        );
      }
      await upsertWedding(weddingPayload(answers));
      persistDraft("2.2", true);
      haptics.success();
      // Підтвердження email у вебі тимчасово пропущене (переривало онбординг) — так само.
      go("2.2");
    } catch (err) {
      if (!useAuthStore.getState().user) setActive(false);
      const message = getErrorMessage(err, "Не вдалось зареєструватись");
      setError(message);
      fail(message);
    } finally {
      setLoading(false);
    }
  }

  async function continueWithSocial(provider: SocialProvider) {
    if (loading || googleLoading) return;
    setError(null);
    setGoogleLoading(true);
    persistDraft("2.1");
    try {
      const names = partnerNames(answers);
      const { created } = await loginWithSocial(provider, {
        name: `${names.partnerOneName} і ${names.partnerTwoName}`,
        silent: true,
        // Новий акаунт — лишаємось в онбордингу; наявний — одразу в кабінет.
        beforeSession: (isNew) => {
          if (isNew) setActive(true);
          else clearDraft();
        },
      });
      if (!created) {
        // Акаунт з цією поштою вже є — його весілля відповідями онбордингу не перезаписуємо.
        toast.success("Ви вже з нами", "Увійшли в наявний акаунт");
        return;
      }
      await upsertWedding(weddingPayload(answers));
      persistDraft("2.2", true);
      haptics.success();
      go("2.2");
    } catch (err) {
      if (!useAuthStore.getState().user) setActive(false);
      if (err instanceof SignInCancelledError) return;
      const message = getErrorMessage(err, "Не вдалось зареєструватись");
      setError(message);
      fail(message);
    } finally {
      setGoogleLoading(false);
    }
  }

  async function continueFromDetails() {
    if (showFieldErrors(detailsErrors(answers))) return;
    setError(null);
    setLoading(true);
    try {
      // «Як ви дізналися» — тільки тут: це питання на кроці 2.2.
      await upsertWedding({ ...weddingPayload(answers), referralSource: referral || undefined });
      persistDraft(3, true);
      go(3);
    } catch (err) {
      const message = getErrorMessage(err, "Не вдалось зберегти дані");
      setError(message);
      fail(message);
    } finally {
      setLoading(false);
    }
  }

  function finishOnboarding() {
    // Root-guard побачить, що онбординг завершено, і відкриє кабінет (Огляд).
    clearDraft();
  }

  // Android «Назад» іде на попередній екран онбордингу (як кнопки «Назад»), а з першого — до входу.
  function stepBack() {
    if (loading) return true;
    if (screen === 2) {
      persistDraft(1);
      go(1);
      return true;
    }
    if (screen === "2.1" && !signedIn) {
      persistDraft(2);
      go(2);
      return true;
    }
    if (screen === "2.2") {
      persistDraft("2.1", true);
      go("2.1");
      return true;
    }
    return false;
  }
  // React Compiler мемоізує колбек за його залежностями — підписка оновлюється разом зі станом.
  useFocusEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", stepBack);
    return () => sub.remove();
  });

  // Навігація завжди на тих самих місцях: «Назад» — стрілка вгорі зліва, «Пропустити» — текст угорі
  // праворуч, головна дія кроку — одна кнопка в закріпленому низу (AuthBar), над клавіатурою.
  const canGoBack = screen !== 3 && !(signedIn && (screen === 1 || screen === 2 || screen === "2.1"));
  function headerBack() {
    if (stepBack()) return;
    if (router.canGoBack()) router.back();
    else router.replace("/login");
  }

  let actions: ReactNode;
  if (screen === 1 || screen === 2) {
    actions = (
      <Button testID="register-next" tone="ink" fullWidth onPress={goNext}>
        Далі
      </Button>
    );
  } else if (screen === "2.1") {
    actions = (
      <Button
        testID="register-submit"
        tone="ink"
        fullWidth
        loading={loading || checkingEmail}
        loadingText="Зберігаємо…"
        onPress={() => void createAccountAndContinue()}
      >
        Продовжити
      </Button>
    );
  } else if (screen === "2.2") {
    actions = (
      <Button
        testID="register-next"
        tone="ink"
        fullWidth
        loading={loading}
        loadingText="Зберігаємо…"
        onPress={() => void continueFromDetails()}
      >
        Далі
      </Button>
    );
  } else {
    actions = (
      <Button testID="register-finish" tone="ink" fullWidth onPress={finishOnboarding}>
        Розпочати
      </Button>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScreenGlow />
      <View style={styles.header}>
        <View style={styles.headerRow}>
          {canGoBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Назад"
              hitSlop={HIT_SLOP}
              testID="register-back"
              style={styles.back}
              onPress={headerBack}
            >
              <BackIcon />
            </Pressable>
          ) : null}
          {screen === 1 ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={HIT_SLOP}
              testID="register-skip"
              style={styles.skip}
              onPress={() => {
                persistDraft(2);
                go(2);
              }}
            >
              <Text variant="link" color={cabinet.textMuted}>
                Пропустити
              </Text>
            </Pressable>
          ) : null}
        </View>
        <OnboardingStepper step={visualStep(screen)} />
      </View>

      <KeyboardAwareScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={[styles.content, screen === 3 && styles.contentCentered]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x3 + AUTH_BAR_HEIGHT}
      >
        {screen === 1 ? (
          <>
            <Title>На якому етапі планування весілля ви зараз?</Title>
            <Subtitle>
              Неважливо, чи ви тільки починаєте шукати ідеї, чи вже рахуєте останні деталі — ми допоможемо організувати все
              необхідне.
            </Subtitle>
            <View style={styles.radios}>
              <RadioGroup label="В якому ви статусі?">
                {PLANNING_OPTIONS.map((option) => (
                  <RadioOption
                    key={option.value}
                    testID={`register-stage-${option.value}`}
                    selected={planningStage === option.value}
                    onSelect={() => setPlanningStage(option.value)}
                  >
                    {option.label}
                  </RadioOption>
                ))}
              </RadioGroup>
            </View>
          </>
        ) : null}

        {screen === 2 ? (
          <>
            <Title>Розкажіть трохи про себе</Title>
            <Subtitle>Як і будь-які хороші стосунки, планування весілля починається з основного.</Subtitle>
            <View style={[styles.card, styles.fields]}>
              <TextInput
                ref={firstNameRef}
                testID="register-first-name"
                size="l"
                label="Імʼя"
                placeholder="Ваше імʼя"
                value={firstName}
                onChangeText={(value) => {
                  setFirstName(value);
                  clearFieldError("firstName");
                }}
                invalid={Boolean(fieldErrors.firstName)}
                hint={fieldErrors.firstName}
                maxLength={NAME_MAX}
                autoComplete="given-name"
                textContentType="givenName"
                autoCapitalize="words"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => partnerRef.current?.focus()}
              />
              <TextInput
                ref={partnerRef}
                testID="register-partner-name"
                size="l"
                label="Імʼя партнера / партнерки"
                placeholder="Імʼя партнера / партнерки"
                value={partnerFirstName}
                onChangeText={(value) => {
                  setPartnerFirstName(value);
                  clearFieldError("partnerFirstName");
                }}
                invalid={Boolean(fieldErrors.partnerFirstName)}
                hint={fieldErrors.partnerFirstName}
                maxLength={NAME_MAX}
                autoComplete="off"
                autoCapitalize="words"
                returnKeyType="done"
              />
              <View>
                <DateInput
                  testID="register-date"
                  label="Дата весілля"
                  value={date}
                  onChange={(value) => {
                    setDate(value);
                    clearFieldError("date");
                  }}
                  disabled={dateUndecided}
                />
                <FieldError message={fieldErrors.date} />
                <View style={styles.checkbox}>
                  <Checkbox
                    testID="register-date-undecided"
                    label="Ми ще вирішуємо"
                    checked={dateUndecided}
                    onCheckedChange={(value) => {
                      setDateUndecided(value);
                      clearFieldError("date");
                    }}
                  />
                </View>
              </View>
            </View>
          </>
        ) : null}

        {screen === "2.1" ? (
          <>
            <Title>Перш ніж іти далі, збережемо ваші відповіді</Title>
            <Subtitle>
              Неважливо, чи ви лише шукаєте ідеї, чи вже рахуєте останні деталі — допоможемо зібрати все потрібне.
            </Subtitle>
            <View style={[styles.card, styles.accountCard]}>
              <Button
                tone="soft"
                fullWidth
                icon={<GoogleIcon />}
                loading={googleLoading}
                loadingText="Зберігаємо…"
                onPress={() => {
                  if (googleSignInAvailable()) {
                    void continueWithSocial("google");
                    return;
                  }
                  persistDraft("2.1");
                  toast.info("Вхід через Google скоро зʼявиться");
                }}
              >
                Продовжити з Google
              </Button>
              <AppleSignInButton
                disabled={loading || googleLoading}
                onPress={() => void continueWithSocial("apple")}
              />
              <View style={styles.or}>
                <View style={styles.orLine} />
                <Text variant="small" color={cabinet.hint}>
                  або
                </Text>
                <View style={styles.orLine} />
              </View>
              <View style={styles.accountFields}>
                <TextInput
                  ref={emailRef}
                  testID="register-email"
                  size="l"
                  label="Електронна пошта"
                  placeholder="name@example.com"
                  value={email}
                  onChangeText={(value) => {
                    setEmail(value);
                    setError(null);
                    clearFieldError("email");
                  }}
                  invalid={Boolean(fieldErrors.email)}
                  hint={fieldErrors.email}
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
                  testID="register-password"
                  size="l"
                  label="Пароль"
                  placeholder="········"
                  hint={fieldErrors.password ?? "8 або більше символів"}
                  invalid={Boolean(fieldErrors.password)}
                  value={password}
                  onChangeText={(value) => {
                    setPassword(value);
                    clearFieldError("password");
                  }}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  passwordRules={`minlength: ${MIN_PASSWORD};`}
                  returnKeyType="go"
                  onSubmitEditing={() => void createAccountAndContinue()}
                />
              </View>
            </View>
          </>
        ) : null}

        {screen === "2.2" ? (
          <>
            <Title>Розкажіть більше про ваше весілля</Title>

            <View style={styles.question}>
              <Text variant="labelS" style={styles.questionLabel}>
                У якому місті буде ваше весілля?
              </Text>
              <CityField
                city={city}
                undecided={cityUndecided}
                onCityChange={(value) => {
                  setCity(value);
                  clearFieldError("city");
                  if (value.trim()) setCityUndecided(false);
                }}
                onToggleUndecided={() => {
                  const next = !cityUndecided;
                  if (next) setCity("");
                  setCityUndecided(next);
                  clearFieldError("city");
                }}
              />
              <FieldError message={fieldErrors.city} />
            </View>

            <View style={styles.question}>
              <Text variant="labelS" style={styles.questionLabel}>
                Скільки гостей ви приблизно плануєте запросити?
              </Text>
              <View style={styles.chips} accessibilityRole="radiogroup">
                {GUEST_BANDS.map((band) => (
                  <OnboardingChip
                    key={band.id}
                    testID={`register-guests-${band.id}`}
                    selected={guestBand === band.id}
                    onPress={() => {
                      setGuestBand(band.id);
                      clearFieldError("guests");
                    }}
                  >
                    {band.label}
                  </OnboardingChip>
                ))}
              </View>
              <FieldError message={fieldErrors.guests} />
            </View>

            <View style={styles.question}>
              <Text variant="labelS" style={styles.questionLabel}>
                Як ви дізналися про нас?
              </Text>
              <View style={styles.chips} accessibilityRole="radiogroup">
                {REFERRAL_OPTIONS.map((option, index) => (
                  <OnboardingChip
                    key={option}
                    testID={`register-referral-${index}`}
                    selected={referral === option}
                    onPress={() => setReferral(option)}
                  >
                    {option}
                  </OnboardingChip>
                ))}
              </View>
            </View>
          </>
        ) : null}

        {screen === 3 ? (
          <View style={styles.done} testID="register-done">
            <Image source={doneImage} style={styles.doneImage} contentFit="cover" accessibilityIgnoresInvertColors />
            <Text variant="postHeadline" color={cabinet.textStrong} style={styles.doneTitle} accessibilityRole="header">
              Усе готово!
            </Text>
            <Text variant="bodyRelaxed" color={cabinet.textMuted} style={styles.doneText}>
              Ваш профіль створено. Тепер можна починати планувати весілля своєї мрії без стресу й турбот.
            </Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.error}>
            <Text color={cabinet.errorBoxText} style={styles.errorText}>
              {error}
            </Text>
          </View>
        ) : null}
      </KeyboardAwareScrollView>
      <AuthBar>{actions}</AuthBar>
    </SafeAreaView>
  );
}

function Title({ children }: { children: ReactNode }) {
  return (
    <Text variant="postHeadline" color={cabinet.textStrong} accessibilityRole="header">
      {children}
    </Text>
  );
}

function Subtitle({ children }: { children: ReactNode }) {
  return (
    <Text variant="bodyRelaxed" color={cabinet.textMuted} style={styles.subtitle}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerRow: {
    height: HEADER_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    marginLeft: -spacing.md, // іконка на одній лінії з текстом нижче
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
  },
  skip: {
    marginLeft: "auto",
    paddingVertical: spacing.sm,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.x3,
    paddingBottom: spacing.x5,
  },
  contentCentered: {
    justifyContent: "center",
  },
  subtitle: {
    marginTop: spacing.md,
  },
  // Біла картка форми без рамки (як AuthCard на вході)
  card: {
    padding: spacing.xxl,
    borderRadius: radii.x3,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.planCardShadow,
  },
  radios: {
    marginTop: spacing.x3,
  },
  fields: {
    marginTop: spacing.x3,
    gap: spacing.xxl,
  },
  checkbox: {
    marginTop: spacing.lg,
  },
  accountCard: {
    marginTop: spacing.x3,
  },
  or: {
    marginVertical: spacing.xxl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: cabinet.divider,
  },
  accountFields: {
    gap: spacing.xl,
  },
  question: {
    marginTop: spacing.x5,
  },
  questionLabel: {
    marginBottom: spacing.md,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  done: {
    alignItems: "center",
  },
  doneImage: {
    width: "100%",
    aspectRatio: DONE_IMAGE_RATIO,
  },
  doneTitle: {
    marginTop: spacing.x3,
    textAlign: "center",
  },
  doneText: {
    marginTop: spacing.xl,
    textAlign: "center",
  },
  error: {
    marginTop: spacing.x3,
    borderRadius: radii.xxl,
    backgroundColor: cabinet.errorBox,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  errorText: {
    textAlign: "center",
  },
});
