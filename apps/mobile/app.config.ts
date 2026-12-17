import type { ConfigContext, ExpoConfig } from "expo/config";
import { withAndroidManifest, withAndroidStyles, type ConfigPlugin } from "expo/config-plugins";

// Адреса API вшивається в апку на етапі збірки зі змінної EXPO_PUBLIC_API_URL
// (локально — apps/mobile/.env, у збірках EAS — профіль у eas.json, крок 0.7).
// Таблиця середовищ — docs/mobileApp/API.md, розділ 8.
const PROD_PROFILES = new Set(["preview", "production"]);

// Вхід через Apple і Google на iOS вмикаються змінними — до налаштування Apple Developer
// і iOS-клієнта Google їх у збірці немає (docs/mobileApp/IOS-SIGN-IN.md).
const appleSignIn = process.env.EXPO_PUBLIC_APPLE_SIGN_IN === "1";
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? "";
// iOS URL scheme Google = Client ID навпаки: com.googleusercontent.apps.<id без суфікса>.
const googleIosUrlScheme = googleIosClientId
  ? `com.googleusercontent.apps.${googleIosClientId.replace(/\.apps\.googleusercontent\.com$/, "")}`
  : "";
const apiUrl = process.env.EXPO_PUBLIC_API_URL;
const easProfile = process.env.EAS_BUILD_PROFILE;

if (easProfile && PROD_PROFILES.has(easProfile)) {
  if (!apiUrl || !apiUrl.startsWith("https://")) {
    throw new Error(
      `[app.config] Профіль "${easProfile}": EXPO_PUBLIC_API_URL має бути https-адресою прод-API, зараз "${apiUrl ?? ""}".`,
    );
  }
}

// Локальна release-збірка для регресії Maestro (TESTING.md, «Швидкий прогін»): E2E_RELEASE=1.
// Release на Android забороняє http, а локальний API — http://10.0.2.2:3001, тож лише для неї
// дозволяємо cleartext. Профілі EAS (preview / production) цього ніколи не отримують.
const e2eRelease = process.env.E2E_RELEASE === "1" && !easProfile;
const withE2eCleartext: ConfigPlugin = (cfg) =>
  withAndroidManifest(cfg, (mod) => {
    const app = mod.modResults.manifest.application?.[0];
    if (app) app.$["android:usesCleartextTraffic"] = "true";
    return mod;
  });

// Апка лише світла (userInterfaceStyle: "light"), але prebuild завжди дає AppTheme на DayNight —
// і нативні діалоги (календар, годинник) у темній темі системи ставали темними (QA-BUGS №29).
const withLightAndroidTheme: ConfigPlugin = (cfg) =>
  withAndroidStyles(cfg, (mod) => {
    const theme = mod.modResults.resources.style?.find((style) => style.$.name === "AppTheme");
    if (theme) theme.$.parent = "Theme.AppCompat.Light.NoActionBar";
    return mod;
  });

export default ({ config }: ConfigContext): ExpoConfig => {
  const app = withLightAndroidTheme(appConfig(config));
  return e2eRelease ? withE2eCleartext(app) : app;
};

const appConfig = (config: ConfigContext["config"]): ExpoConfig => ({
  ...config,
  name: "fata.studio",
  slug: "fata-studio",
  platforms: ["ios", "android"],
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "fatastudio",
  userInterfaceStyle: "light",
  ios: {
    icon: "./assets/expo.icon",
    // Тимчасовий id, справжній погоджуємо на кроці 0.7 (змінити після релізу неможливо).
    bundleIdentifier: "com.anonymous.fatastudio",
    // Capability «Sign In with Apple» (entitlement) — лише коли вхід через Apple увімкнено.
    ...(appleSignIn ? { usesAppleSignIn: true } : {}),
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#FFFFFF",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    // Тимчасовий id, справжній погоджуємо на кроці 0.7 (змінити після релізу неможливо).
    package: "com.anonymous.fatastudio",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "@react-native-community/datetimepicker",
    "expo-sharing",
    ...(appleSignIn ? ["expo-apple-authentication"] : []),
    // Без Firebase плагін лише додає iOS URL scheme; на Android не потрібен (DECISIONS №24).
    ...(googleIosUrlScheme
      ? [["@react-native-google-signin/google-signin", { iosUrlScheme: googleIosUrlScheme }] as [string, object]]
      : []),
    [
      "expo-image-picker",
      {
        photosPermission: "fata.studio потрібен доступ до фото, щоб додати їх на дошку натхнення.",
        cameraPermission: "fata.studio потрібна камера, щоб зробити фото для дошки натхнення.",
        microphonePermission: false,
      },
    ],
    // Source maps і символи для Sentry вантажаться при EAS-збірці з SENTRY_AUTH_TOKEN (EAS secret)
    [
      "@sentry/react-native/expo",
      { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT_MOBILE },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#FFFFFF",
        image: "./assets/images/splash-icon.png",
        imageWidth: 76,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
