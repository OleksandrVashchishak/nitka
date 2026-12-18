"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CityAutocomplete } from "@/components/city-autocomplete";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioOption } from "@/components/ui/radio";
import {
  TextInput,
  textInputControlClassName,
} from "@/components/ui/text-input";
import { checkEmailAvailable } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { GoogleCancelledError, preloadGoogle } from "@/lib/google-auth";
import { upsertWedding } from "@/lib/dashboard-api";
import {
  clearOnboardingDraft,
  loadOnboardingDraft,
  saveOnboardingDraft,
  type OnboardingScreen,
} from "@/lib/onboarding-draft";
import { getHomePath } from "@/lib/routes";
import { getErrorMessage, toast } from "@/lib/toast";

function looksLikeEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function ukDateToIso(value: string) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function isIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Accepts ISO (date input) or legacy ДД.ММ.РРРР from old drafts. */
function normalizeWeddingDate(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (isIsoDate(trimmed)) return trimmed;
  return ukDateToIso(trimmed) ?? "";
}

function fallbackWeddingDate() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

type PlanningStage =
  | "NOT_ENGAGED"
  | "EXPLORING"
  | "PLANNING_NO_VENUE"
  | "PLANNING_WITH_VENUE"
  | "FINAL_DETAILS";

const PLANNING_OPTIONS: Array<{ value: PlanningStage; label: string }> = [
  { value: "NOT_ENGAGED", label: "Ще не заручені" },
  {
    value: "EXPLORING",
    label: "Щойно заручилися і поки придивляємося",
  },
  {
    value: "PLANNING_NO_VENUE",
    label: "Почали планувати, але ще не забронювали місце",
  },
  {
    value: "PLANNING_WITH_VENUE",
    label: "Плануємо весілля і вже забронювали місце",
  },
  {
    value: "FINAL_DETAILS",
    label: "Майже все готово, лишилися лише деталі",
  },
];

const STEPS = [
  { n: 1, label: "Початок" },
  { n: 2, label: "Основне" },
  { n: 3, label: "Завершення" },
] as const;

const GUEST_BANDS = [
  { id: "upto30", label: "До 30", guests: 30 },
  { id: "30-50", label: "30-50", guests: 40 },
  { id: "50-100", label: "50-100", guests: 75 },
  { id: "100-150", label: "100-150", guests: 125 },
  { id: "150-200", label: "150-200", guests: 175 },
  { id: "over200", label: "Понад 200", guests: 250 },
  { id: "unknown", label: "Ще не знаємо", guests: null },
] as const;

const REFERRAL_OPTIONS = [
  "Google",
  "Instagram",
  "TikTok",
  "Facebook",
  "YouTube",
  "Порадили друзі або знайомі",
  "Інше",
  "Не пам'ятаю",
] as const;

const titleClass =
  "w-full text-left font-[family-name:var(--font-unbounded)] text-[28px] font-normal leading-[1.1] text-[#1B1B19] md:text-center md:text-[50px] md:leading-none";

const subtitleClass =
  "mt-4 w-full text-left font-[family-name:var(--font-sans)] text-[14px] font-normal leading-[1.4] text-[#7F7E7C] md:text-center md:leading-[1.5]";

const labelClass =
  "mb-2 block font-[family-name:var(--font-sans)] text-[13px] font-semibold leading-none text-[#1A1A1A]";

const backLinkClass =
  "font-[family-name:var(--font-sans)] text-[14px] font-semibold leading-none text-[#7F7E7C] underline";

const authInputClass = textInputControlClassName({
  size: "l",
  shape: "pill",
});

const SHOW_TEST_TOOLS = process.env.NODE_ENV === "development";

function randomTestCredentials() {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return {
    email: `test+${id}@fata.studio`,
    password: `Test-${id}-1a`,
  };
}

export function RegisterForm() {
  const router = useRouter();
  const register = useAuthStore((s) => s.register);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const [googleLoading, setGoogleLoading] = useState(false);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const [screen, setScreen] = useState<OnboardingScreen>(1);
  const [draftReady, setDraftReady] = useState(false);
  const [planningStage, setPlanningStage] =
    useState<PlanningStage>("PLANNING_WITH_VENUE");
  const [firstName, setFirstName] = useState("");
  const [partnerFirstName, setPartnerFirstName] = useState("");
  const [date, setDate] = useState("");
  const [dateUndecided, setDateUndecided] = useState(false);
  const [city, setCity] = useState("");
  const [cityUndecided, setCityUndecided] = useState(false);
  const [guestBand, setGuestBand] = useState("");
  const [referral, setReferral] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<
    "idle" | "available" | "taken" | "invalid"
  >("idle");

  const partnerOneName = firstName.trim().slice(0, 80);
  const partnerTwoName = partnerFirstName.trim().slice(0, 80);
  const visualStep = screen === "2.1" || screen === "2.2" ? 2 : screen;

  function persistDraft(nextScreen: OnboardingScreen, accountSaved = false) {
    saveOnboardingDraft({
      planningStage,
      firstName,
      partnerFirstName,
      date,
      dateUndecided,
      city,
      cityUndecided,
      guestBand,
      referral,
      screen: nextScreen,
      accountSaved,
    });
  }

  useEffect(() => preloadGoogle(), []);

  useEffect(() => {
    if (!hydrated) return;
    const draft = loadOnboardingDraft();
    if (user && !draft) {
      router.replace(getHomePath(user.role));
      return;
    }
    if (draft) {
      setPlanningStage(
        (PLANNING_OPTIONS.some((option) => option.value === draft.planningStage)
          ? draft.planningStage
          : "PLANNING_WITH_VENUE") as PlanningStage,
      );
      setFirstName(draft.firstName);
      setPartnerFirstName(draft.partnerFirstName);
      setDate(normalizeWeddingDate(draft.date));
      setDateUndecided(draft.dateUndecided);
      setCity(draft.city);
      setCityUndecided(draft.cityUndecided);
      setGuestBand(draft.guestBand);
      setReferral(draft.referral);
      if (user && draft.accountSaved) {
        setScreen(draft.screen === "2.1" ? "2.2" : draft.screen);
      } else if (!user) {
        setScreen(draft.screen === 3 || draft.screen === "2.2" ? "2.1" : draft.screen);
      }
    }
    setDraftReady(true);
  }, [hydrated, user, router]);

  function guestsPayload() {
    const band = GUEST_BANDS.find((item) => item.id === guestBand);
    if (!band || band.guests === null) {
      return { guests: 1, guestsUndecided: true };
    }
    return { guests: band.guests, guestsUndecided: false };
  }

  async function saveWedding() {
    const guests = guestsPayload();
    // API вимагає дату: поки її немає, шлемо тимчасову й прапорець dateUndecided.
    const noDate = dateUndecided || !isIsoDate(date);
    await upsertWedding({
      date: noDate ? fallbackWeddingDate() : date,
      dateUndecided: noDate,
      city: cityUndecided || !city.trim() ? "Ще вирішуємо" : city.trim(),
      guests: guests.guests,
      budget: 0,
      partnerOneName,
      partnerTwoName,
      planningStage,
      cityUndecided: cityUndecided || !city.trim(),
      guestsUndecided: guests.guestsUndecided,
      referralSource: referral || undefined,
    });
  }

  async function goNext() {
    setError(null);
    if (screen === 2) {
      if (!firstName.trim() || !partnerFirstName.trim()) {
        toast.error("Заповни імена для вас обох");
        return;
      }
      if (!dateUndecided && !isIsoDate(date)) {
        toast.error("Обери дату весілля або познач «Ми ще вирішуємо»");
        return;
      }
      if (useAuthStore.getState().user) {
        // Акаунт уже є (Google зі сторінки входу) — крок акаунта пропускаємо.
        await createAccountAndContinue();
        return;
      }
      persistDraft("2.1");
      setScreen("2.1");
      return;
    }
    if (screen === 1) {
      persistDraft(2);
      setScreen(2);
    }
  }

  async function createAccountAndContinue() {
    const alreadySignedIn = Boolean(useAuthStore.getState().user);
    if (!alreadySignedIn) {
      if (!email.trim() || password.length < 8) {
        toast.error("Вкажи email і пароль щонайменше з 8 символів");
        return;
      }
      if (!looksLikeEmail(email)) {
        setEmailStatus("invalid");
        toast.error("Вкажи коректний email");
        return;
      }
      setCheckingEmail(true);
      try {
        const result = await checkEmailAvailable(email);
        if (!result.available) {
          setEmailStatus("taken");
          setError("Цей email уже зайнятий. Увійди або обери інший.");
          toast.error("Цей email уже зайнятий");
          return;
        }
      } catch (err) {
        const message = getErrorMessage(err, "Не вдалось перевірити email");
        setError(message);
        toast.error(message);
        return;
      } finally {
        setCheckingEmail(false);
      }
    }

    setError(null);
    setLoading(true);
    try {
      persistDraft("2.1");
      if (!useAuthStore.getState().user) {
        await register(
          {
            name: `${partnerOneName} і ${partnerTwoName}`,
            email: email.trim(),
            password,
            role: "COUPLE",
          },
          { silent: true },
        );
      }
      await saveWedding();
      persistDraft("2.2", true);
      // Email confirm step temporarily skipped — it interrupts onboarding.
      setScreen("2.2");
    } catch (err) {
      toast.error(getErrorMessage(err, "Не вдалось зареєструватись"));
      setError(getErrorMessage(err, "Не вдалось зареєструватись"));
    } finally {
      setLoading(false);
    }
  }

  async function continueWithGoogle() {
    setError(null);
    setGoogleLoading(true);
    try {
      persistDraft("2.1");
      const { created } = await loginWithGoogle({
        name: `${partnerOneName} і ${partnerTwoName}`,
        silent: true,
      });
      if (!created) {
        // Акаунт з цією поштою вже є — не перезаписуємо його весілля відповідями онбордингу.
        clearOnboardingDraft();
        toast.success("Ви вже з нами", "Увійшли в наявний акаунт");
        router.push(getHomePath(useAuthStore.getState().user?.role));
        return;
      }
      await saveWedding();
      persistDraft("2.2", true);
      setScreen("2.2");
    } catch (err) {
      if (err instanceof GoogleCancelledError) return;
      const message = getErrorMessage(err, "Не вдалось увійти через Google");
      setError(message);
      toast.error(message);
    } finally {
      setGoogleLoading(false);
    }
  }

  async function continueFromDetails() {
    if (!cityUndecided && !city.trim()) {
      toast.error("Вкажи місто або обери «Ще не знаємо»");
      return;
    }
    if (!guestBand) {
      toast.error("Обери орієнтовну кількість гостей");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await saveWedding();
      persistDraft(3, true);
      setScreen(3);
    } catch (err) {
      toast.error(getErrorMessage(err, "Не вдалось зберегти дані"));
      setError(getErrorMessage(err, "Не вдалось зберегти дані"));
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (screen === "2.1") {
      void createAccountAndContinue();
      return;
    }
    if (screen === "2.2") {
      void continueFromDetails();
      return;
    }
    if (screen !== 3) {
      void goNext();
    }
  }

  function finishOnboarding() {
    clearOnboardingDraft();
    router.push(getHomePath(user?.role ?? "COUPLE"));
  }

  async function createTestUser() {
    if (!SHOW_TEST_TOOLS || loading) return;
    setError(null);
    setLoading(true);
    try {
      const creds = randomTestCredentials();
      await register(
        {
          name: "Тест і Партнер",
          email: creds.email,
          password: creds.password,
          role: "COUPLE",
        },
        { silent: true },
      );
      await upsertWedding({
        date: fallbackWeddingDate(),
        city: "Київ",
        guests: 75,
        budget: 0,
        partnerOneName: "Тест",
        partnerTwoName: "Партнер",
        planningStage,
        cityUndecided: false,
        guestsUndecided: false,
      });
      clearOnboardingDraft();
      toast.success("Тест юзер", creds.email);
      router.push(getHomePath("COUPLE"));
    } catch (err) {
      const message = getErrorMessage(err, "Не вдалось створити тест юзера");
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  const stepper = (
    <ol className="flex items-center gap-4 md:gap-6">
      {STEPS.map((item) => {
        const active = item.n === visualStep;
        const done = item.n < visualStep;
        return (
          <li key={item.n} className="flex items-center gap-2.5">
            <span
              className={`flex size-[23px] shrink-0 items-center justify-center rounded-full font-[family-name:var(--font-sans)] text-[12px] font-semibold leading-none ${
                done
                  ? "bg-[#61040F] text-[#F0FEBB]"
                  : active
                    ? "border border-[#61040F] bg-[#FFFDF7] text-[#61040F]"
                    : "border border-[#CFCFCF] text-[#CFCFCF]"
              }`}
              aria-current={active ? "step" : undefined}
            >
              {done ? <CheckIcon /> : item.n}
            </span>
            <span
              className={`font-[family-name:var(--font-sans)] text-[12px] font-semibold leading-none md:text-[14px] ${
                done || active ? "text-[#1B1B19]" : "text-[#CFCFCF]"
              }`}
            >
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );

  if (!draftReady) {
    return <div className="min-h-screen bg-[#FFFDF7]" />;
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#FFFDF7] text-[#1A1A1A]">
      <header className="flex flex-col items-start gap-4 px-5 pt-5 pb-2 md:flex-row md:items-center md:justify-between md:border-b md:border-[#EBE5D4] md:px-10 md:py-6">
        <BrandLogo />
        {stepper}
      </header>

      <form onSubmit={onSubmit} className="flex flex-1 flex-col">
        <div
          className={`onboarding-step mx-auto flex flex-1 flex-col px-5 pb-8 pt-6 md:px-0 md:pt-16 ${
            screen === 3 ? "items-center justify-center" : ""
          }`}
        >
          {screen === 1 ? (
            <>
              <h1 className={titleClass}>
                На якому етапі планування весілля ви зараз?
              </h1>
              <p className={subtitleClass}>
                Неважливо, чи ви тільки починаєте шукати ідеї, чи вже рахуєте
                останні деталі — ми допоможемо організувати все необхідне.
              </p>
              <p className="mt-8 text-left font-[family-name:var(--font-sans)] text-[13px] font-semibold uppercase leading-none tracking-[0.1em] text-[#1A1A1A] md:mt-10">
                В якому ви статусі?
              </p>
              <RadioGroup className="mt-3">
                {PLANNING_OPTIONS.map((option) => (
                  <RadioOption
                    key={option.value}
                    selected={planningStage === option.value}
                    onSelect={() => setPlanningStage(option.value)}
                  >
                    {option.label}
                  </RadioOption>
                ))}
              </RadioGroup>
            </>
          ) : null}

          {screen === 2 ? (
            <>
              <h1 className={titleClass}>Розкажіть трохи про себе</h1>
              <p className={subtitleClass}>
                Як і будь-які хороші стосунки, планування весілля починається з
                основного.
              </p>
              <div className="mx-auto mt-8 grid w-full gap-y-5 md:mt-10">
                <TextInput
                  size="l"
                  shape="pill"
                  label="Імʼя"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="Ваше імʼя"
                  autoComplete="given-name"
                  maxLength={40}
                />
                <TextInput
                  size="l"
                  shape="pill"
                  label="Імʼя партнера / партнерки"
                  value={partnerFirstName}
                  onChange={(event) => setPartnerFirstName(event.target.value)}
                  placeholder="Імʼя партнера / партнерки"
                  autoComplete="off"
                  maxLength={40}
                />
                <div>
                  <TextInput
                    size="l"
                    shape="pill"
                    label="Дата весілля"
                    type="date"
                    value={date}
                    disabled={dateUndecided}
                    onChange={(event) => setDate(event.target.value)}
                    inputClassName={date ? "" : "text-[#1a1a1a]/45"}
                    autoComplete="off"
                  />
                  <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-[family-name:var(--font-sans)] text-[12px] font-normal leading-none text-[#1A1A1A]">
                    <Checkbox
                      checked={dateUndecided}
                      onCheckedChange={setDateUndecided}
                      aria-label="Ми ще вирішуємо"
                    />
                    Ми ще вирішуємо
                  </label>
                </div>
              </div>
              <div className="mt-10 flex items-center justify-center gap-2.5 md:mt-12">
                <Button
                  type="button"
                  tone="ghost"
                  onClick={() => {
                    setError(null);
                    persistDraft(1);
                    setScreen(1);
                  }}
                  className="w-full md:w-[295px]"
                >
                  Назад
                </Button>
                <Button
                  type="button"
                  tone="dark"
                  onClick={() => void goNext()}
                  className="w-full md:w-[295px]"
                >
                  Далі
                </Button>
              </div>
            </>
          ) : null}

          {screen === "2.1" ? (
            <div className="mx-auto w-full">
              <h1 className={titleClass}>
                Перш ніж іти далі, збережемо ваші відповіді
              </h1>
              <p className={subtitleClass}>
                Неважливо, чи ви лише шукаєте ідеї, чи вже рахуєте останні
                деталі — допоможемо зібрати все потрібне.
              </p>
              <Button
                type="button"
                size="m"
                tone="outline"
                fullWidth
                className="mt-8 md:mt-10"
                loading={googleLoading}
                loadingText="Зберігаємо…"
                disabled={loading}
                onClick={() => void continueWithGoogle()}
              >
                <GoogleIcon />
                Продовжити з Google
              </Button>
              <div className="my-6 flex items-center gap-3 text-[13px] text-[#1a1a1a]/40">
                <span className="h-px flex-1 bg-[#1a1a1a]/12" />
                або
                <span className="h-px flex-1 bg-[#1a1a1a]/12" />
              </div>
              <div className="space-y-4">
                <TextInput
                  size="l"
                  shape="pill"
                  label="Електронна пошта"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setEmailStatus("idle");
                    setError(null);
                  }}
                  inputClassName={
                    emailStatus === "taken" || emailStatus === "invalid"
                      ? "border-red-300"
                      : emailStatus === "available"
                        ? "border-[#8a9a6b]"
                        : ""
                  }
                  placeholder="name@example.com"
                />
                <TextInput
                  size="l"
                  shape="pill"
                  label="Пароль"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="········"
                  hint="8 або більше символів"
                />
              </div>
              <Button
                type="submit"
                tone="dark"
                fullWidth
                loading={loading || checkingEmail}
                loadingText="Зберігаємо…"
                className="mt-8 md:mt-10"
              >
                Продовжити
              </Button>
            </div>
          ) : null}

          {screen === "2.2" ? (
            <div className="mx-auto w-full">
              <h1 className={titleClass}>Розкажіть більше про ваше весілля</h1>

              <div className="mt-8">
                <p className={labelClass}>
                  У якому місті буде ваше весілля?
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative min-w-0 flex-1">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#1a1a1a]/40">
                      <SearchIcon />
                    </span>
                    <CityAutocomplete
                      value={cityUndecided ? "" : city}
                      onChange={(value) => {
                        setCity(value);
                        if (value.trim()) setCityUndecided(false);
                      }}
                      disabled={cityUndecided}
                      placeholder="Введіть місто"
                      className={`${authInputClass} pl-11`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCityUndecided((value) => {
                        const next = !value;
                        if (next) setCity("");
                        return next;
                      });
                    }}
                    className={`h-[46px] shrink-0 cursor-pointer rounded-[40px] border px-5 text-[14px] transition-all duration-150 ease-out hover:border-[#61040f]/50 active:scale-[0.97] ${
                      cityUndecided
                        ? "border-[#61040f] bg-[#F0FEBB] hover:bg-[#e8f9a8]"
                        : "border-[#EBE5D4] bg-[#FFFDF7] hover:bg-[#F7F3E8]"
                    }`}
                  >
                    Ще не знаємо
                  </button>
                </div>
              </div>

              <div className="mt-8">
                <p className={labelClass}>
                  Скільки гостей ви приблизно плануєте запросити?
                </p>
                <div className="flex flex-wrap gap-2">
                  {GUEST_BANDS.map((band) => (
                    <Chip
                      key={band.id}
                      selected={guestBand === band.id}
                      onClick={() => setGuestBand(band.id)}
                    >
                      {band.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="mt-8">
                <p className={labelClass}>
                  Як ви дізналися про нас?
                </p>
                <div className="flex flex-wrap gap-2">
                  {REFERRAL_OPTIONS.map((option) => (
                    <Chip
                      key={option}
                      selected={referral === option}
                      onClick={() => setReferral(option)}
                    >
                      {option}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="mt-10 flex items-center justify-center gap-2.5">
                <Button
                  type="button"
                  tone="ghost"
                  onClick={() => {
                    setError(null);
                    persistDraft("2.1", true);
                    setScreen("2.1");
                  }}
                  className="w-full md:w-[295px]"
                >
                  Назад
                </Button>
                <Button
                  type="submit"
                  tone="dark"
                  loading={loading}
                  loadingText="Зберігаємо…"
                  className="w-full md:w-[295px]"
                >
                  Далі
                </Button>
              </div>
            </div>
          ) : null}

          {screen === 3 ? (
            <div className="flex w-full flex-col items-center text-center">
              <div className="aspect-[499/466] w-full max-w-[499px] overflow-hidden md:h-[466px] md:w-[499px] md:max-w-[499px]">
                <img
                  src="/landing/compare-1.jpg"
                  alt=""
                  className="size-full object-cover object-center grayscale contrast-[1.05] saturate-0"
                />
              </div>
              <h1 className={`${titleClass} mt-6 text-center`}>Усе готово!</h1>
              <p className="mt-4 w-full max-w-[620px] text-center font-[family-name:var(--font-sans)] text-[14px] font-normal leading-[1.5] text-[#1A1A1A]">
                Ваш профіль створено. Тепер можна починати планувати весілля
                своєї мрії без стресу й турбот.
              </p>
              <Button
                type="button"
                tone="dark"
                size="xl"
                onClick={finishOnboarding}
                className="mt-8"
              >
                Розпочати
              </Button>
            </div>
          ) : null}

          {error ? (
            <p className="mt-6 rounded-2xl bg-red-50 px-4 py-3 text-center text-sm text-red-700">
              {error}
            </p>
          ) : null}
        </div>

        {screen === 1 ? (
          <div className="onboarding-step mx-auto flex items-center justify-between gap-3 px-5 pb-8 md:px-0 md:pb-10">
            <button
              type="button"
              onClick={() => {
                persistDraft(2);
                setScreen(2);
              }}
              className={backLinkClass}
            >
              Пропустити
            </button>
            {SHOW_TEST_TOOLS ? (
              <Button
                type="button"
                tone="outline"
                size="m"
                loading={loading}
                onClick={() => void createTestUser()}
              >
                тест юзер
              </Button>
            ) : null}
            <Button
              type="button"
              tone="dark"
              onClick={() => void goNext()}
              className="w-[119px] md:w-[203px]"
            >
              Далі
            </Button>
          </div>
        ) : null}
      </form>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 23 23" className="size-[23px]" fill="none" aria-hidden>
      <path
        d="M16.17 8 9.75 14.416 6.83 11.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 16 16" className="size-4" fill="none" aria-hidden>
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10.5 10.5 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 cursor-pointer rounded-[40px] border px-4 py-2.5 text-[14px] leading-none transition-all duration-150 ease-out hover:border-[#61040f]/50 active:scale-[0.97] ${
        selected
          ? "border-[#61040f] bg-[#F0FEBB] hover:bg-[#e8f9a8]"
          : "border-[#EBE5D4] bg-[#FFFDF7] hover:bg-[#F7F3E8]"
      }`}
    >
      {children}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
