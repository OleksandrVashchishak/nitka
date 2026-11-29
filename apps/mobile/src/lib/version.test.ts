import {
  compareVersions,
  getUpdateStatus,
  shouldShowUpdateHint,
  UPDATE_HINT_INTERVAL_MS,
} from "./version";

const info = { minSupported: "1.2.0", latest: "1.4.0", storeUrl: "" };

test("порівнює семвер по числах, а не як рядки", () => {
  expect(compareVersions("1.10.0", "1.9.0")).toBeGreaterThan(0);
  expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
  expect(compareVersions("1.0", "1.0.1")).toBeLessThan(0);
});

test("нижче за minSupported — оновлення обов'язкове", () => {
  expect(getUpdateStatus("1.1.9", info)).toBe("required");
});

test("між minSupported і latest — підказка", () => {
  expect(getUpdateStatus("1.2.0", info)).toBe("optional");
  expect(getUpdateStatus("1.3.5", info)).toBe("optional");
});

test("остання версія — нічого не показуємо", () => {
  expect(getUpdateStatus("1.4.0", info)).toBe("none");
  expect(getUpdateStatus("2.0.0", info)).toBe("none");
});

test("підказка не частіше ніж раз на інтервал", () => {
  const now = 1_000_000_000_000;
  expect(shouldShowUpdateHint(null, now)).toBe(true);
  expect(shouldShowUpdateHint(now - UPDATE_HINT_INTERVAL_MS + 1, now)).toBe(false);
  expect(shouldShowUpdateHint(now - UPDATE_HINT_INTERVAL_MS, now)).toBe(true);
});
