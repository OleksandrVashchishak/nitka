// Логіка примусового оновлення (docs/mobileApp/API.md, розділ 4). Чисті функції.

export type PlatformVersion = {
  minSupported: string;
  latest: string;
  storeUrl: string;
};

export type AppVersionInfo = {
  ios: PlatformVersion;
  android: PlatformVersion;
};

export type UpdateStatus = "required" | "optional" | "none";

/** Підказку «є нова версія» показуємо не частіше, ніж раз на 3 дні. */
export const UPDATE_HINT_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000;

function parts(version: string) {
  return version.split(".").map((part) => Number.parseInt(part, 10) || 0);
}

/** <0, якщо a старша за b; 0, якщо рівні; >0, якщо a новіша. */
export function compareVersions(a: string, b: string) {
  const pa = parts(a);
  const pb = parts(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function getUpdateStatus(current: string, info: PlatformVersion): UpdateStatus {
  if (compareVersions(current, info.minSupported) < 0) return "required";
  if (compareVersions(current, info.latest) < 0) return "optional";
  return "none";
}

export function shouldShowUpdateHint(lastShownAt: number | null, now: number) {
  return lastShownAt === null || now - lastShownAt >= UPDATE_HINT_INTERVAL_MS;
}
