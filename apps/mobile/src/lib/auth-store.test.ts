import * as SecureStore from "expo-secure-store";

import { isNetworkError, RESTORE_WAIT_MS, useAuthStore } from "@/lib/auth-store";
import { useToastStore } from "@/lib/toast";

const secure = SecureStore as typeof SecureStore & { __reset: () => void };

const user = { id: "u1", email: "couple@test.local", name: "Марія і Андрій", role: "COUPLE" as const };
const tokens = { accessToken: "access-1", refreshToken: "refresh-1" };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  secure.__reset();
  useToastStore.getState().clear();
  useAuthStore.setState({ user: null, accessToken: null, refreshToken: null, hydrated: false });
  fetchMock = jest.spyOn(globalThis, "fetch");
});

afterEach(() => {
  fetchMock.mockRestore();
});

test("вхід зберігає сесію в SecureStore", async () => {
  fetchMock.mockResolvedValueOnce(json({ ...tokens, user }));

  await useAuthStore.getState().login("couple@test.local", "secret");

  expect(useAuthStore.getState().user).toEqual(user);
  expect(await SecureStore.getItemAsync("fata.auth.access")).toBe("access-1");
  expect(await SecureStore.getItemAsync("fata.auth.refresh")).toBe("refresh-1");
});

test("після перезапуску сесія відновлюється зі сховища", async () => {
  await SecureStore.setItemAsync("fata.auth.access", "access-1");
  await SecureStore.setItemAsync("fata.auth.refresh", "refresh-1");
  fetchMock.mockResolvedValueOnce(json(user)); // /api/auth/me

  await useAuthStore.getState().hydrate();

  const state = useAuthStore.getState();
  expect(state.hydrated).toBe(true);
  expect(state.user).toEqual(user);
  expect(state.accessToken).toBe("access-1");
});

test("протухлий access-токен оновлюється через refresh", async () => {
  await SecureStore.setItemAsync("fata.auth.access", "old");
  await SecureStore.setItemAsync("fata.auth.refresh", "refresh-1");
  fetchMock
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401)) // me
    .mockResolvedValueOnce(json({ accessToken: "access-2", refreshToken: "refresh-2", user })); // refresh

  await useAuthStore.getState().hydrate();

  expect(useAuthStore.getState().accessToken).toBe("access-2");
  expect(await SecureStore.getItemAsync("fata.auth.refresh")).toBe("refresh-2");
});

test("сервер відхилив refresh — сесія стирається", async () => {
  await SecureStore.setItemAsync("fata.auth.access", "old");
  await SecureStore.setItemAsync("fata.auth.refresh", "dead");
  fetchMock
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401))
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401));

  await useAuthStore.getState().hydrate();

  expect(useAuthStore.getState().user).toBeNull();
  expect(await SecureStore.getItemAsync("fata.auth.access")).toBeNull();
});

test("без мережі на старті сесія лишається (офлайн-запуск)", async () => {
  await SecureStore.setItemAsync("fata.auth.access", "access-1");
  await SecureStore.setItemAsync("fata.auth.refresh", "refresh-1");
  await SecureStore.setItemAsync("fata.auth.user", JSON.stringify(user));
  fetchMock.mockRejectedValue(new TypeError("Network request failed"));

  await useAuthStore.getState().hydrate();

  expect(useAuthStore.getState().user).toEqual(user);
  expect(useAuthStore.getState().accessToken).toBe("access-1");
});

test("без мережі на старті сесія лишається й з помилкою fetch у RN 0.88", async () => {
  await SecureStore.setItemAsync("fata.auth.access", "access-1");
  await SecureStore.setItemAsync("fata.auth.refresh", "refresh-1");
  await SecureStore.setItemAsync("fata.auth.user", JSON.stringify(user));
  // Нативний fetch RN 0.88 кидає звичайний Error, а не TypeError.
  fetchMock.mockRejectedValue(new Error("fetch failed: java.net.ConnectException: Failed to connect to /10.0.2.2:3001"));

  await useAuthStore.getState().hydrate();

  expect(useAuthStore.getState().user).toEqual(user);
  expect(useAuthStore.getState().accessToken).toBe("access-1");
});

test("isNetworkError: помилки fetch — так, відповіді сервера — ні", () => {
  expect(isNetworkError(new TypeError("Network request failed"))).toBe(true);
  expect(isNetworkError(new Error("fetch failed: java.net.SocketTimeoutException"))).toBe(true);
  expect(isNetworkError(new Error("Unauthorized"))).toBe(false);
  expect(isNetworkError(new Error("Невірний email або пароль"))).toBe(false);
  expect(isNetworkError("fetch failed")).toBe(false);
});

test("вихід чистить сесію навіть без відповіді сервера", async () => {
  useAuthStore.getState().setSession({ user, ...tokens });
  fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));

  await useAuthStore.getState().logout();

  expect(useAuthStore.getState().user).toBeNull();
  expect(await SecureStore.getItemAsync("fata.auth.user")).toBeNull();
  expect(useToastStore.getState().items.at(-1)?.title).toBe("Ви вийшли з акаунта");
});

test("сплеш не чекає на мережу без відповіді: сесія зі сховища за RESTORE_WAIT_MS", async () => {
  jest.useFakeTimers();
  try {
    await SecureStore.setItemAsync("fata.auth.access", "access-1");
    await SecureStore.setItemAsync("fata.auth.refresh", "refresh-1");
    await SecureStore.setItemAsync("fata.auth.user", JSON.stringify(user));
    fetchMock.mockImplementation(() => new Promise(() => undefined)); // мережа мовчить

    const done = useAuthStore.getState().hydrate();
    await jest.advanceTimersByTimeAsync(RESTORE_WAIT_MS);
    await done;

    expect(useAuthStore.getState().hydrated).toBe(true);
    expect(useAuthStore.getState().accessToken).toBe("access-1");
  } finally {
    jest.useRealTimers();
  }
});
