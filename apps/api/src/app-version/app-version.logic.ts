/**
 * Версії мобільної апки для примусового оновлення (docs/mobileApp/API.md, розділ 4).
 * Значення з env, щоб міняти без деплою коду. Ендпоінт публічний і ніколи не падає.
 */
export type AppPlatformVersion = {
  minSupported: string;
  latest: string;
  storeUrl: string;
};

export type AppVersionInfo = {
  ios: AppPlatformVersion;
  android: AppPlatformVersion;
};

const DEFAULT_VERSION = '1.0.0';
const SEMVER = /^\d+\.\d+\.\d+$/;

type Env = Record<string, string | undefined>;

function version(env: Env, key: string) {
  const value = env[key]?.trim();
  return value && SEMVER.test(value) ? value : DEFAULT_VERSION;
}

function platform(env: Env, prefix: 'APP_IOS' | 'APP_ANDROID'): AppPlatformVersion {
  return {
    minSupported: version(env, `${prefix}_MIN`),
    latest: version(env, `${prefix}_LATEST`),
    storeUrl: env[`${prefix}_STORE_URL`]?.trim() ?? '',
  };
}

export function readAppVersionInfo(env: Env): AppVersionInfo {
  return {
    ios: platform(env, 'APP_IOS'),
    android: platform(env, 'APP_ANDROID'),
  };
}
