import * as SecureStore from "expo-secure-store";

import { useAuthStore } from "@/lib/auth-store";
import { apiFetch } from "@/lib/client-api";
import { useToastStore } from "@/lib/toast";

const secure = SecureStore as typeof SecureStore & { __reset: () => void };
const user = { id: "u1", email: "couple@test.local", name: "Марія", role: "COUPLE" as const };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function authHeader(call: unknown[]) {
  return new Headers((call[1] as RequestInit).headers).get("Authorization");
}

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  secure.__reset();
  useToastStore.getState().clear();
  useAuthStore.setState({ user, accessToken: "old", refreshToken: "refresh-1", hydrated: true });
  fetchMock = jest.spyOn(globalThis, "fetch");
});

afterEach(() => {
  fetchMock.mockRestore();
});

test("додає Bearer-токен", async () => {
  fetchMock.mockResolvedValueOnce(json({ ok: true }));

  await apiFetch("/api/guests");

  expect(authHeader(fetchMock.mock.calls[0])).toBe("Bearer old");
});

test("401 → один рефреш і повтор запиту з новим токеном", async () => {
  fetchMock
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401))
    .mockResolvedValueOnce(json({ accessToken: "new", refreshToken: "refresh-2", user }))
    .mockResolvedValueOnce(json({ guests: [] }));

  await expect(apiFetch("/api/guests")).resolves.toEqual({ guests: [] });

  expect(fetchMock).toHaveBeenCalledTimes(3);
  expect(authHeader(fetchMock.mock.calls[2])).toBe("Bearer new");
  expect(useAuthStore.getState().accessToken).toBe("new");
});

test("рефреш не вдався — вихід і помилка", async () => {
  fetchMock
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401))
    .mockResolvedValueOnce(json({ message: "Unauthorized" }, 401));

  await expect(apiFetch("/api/guests")).rejects.toThrow("Unauthorized");
  expect(useAuthStore.getState().user).toBeNull();
});

test("помилка мутації показує тост, читання — ні", async () => {
  fetchMock.mockImplementation(async () =>
    json({ message: ["Імʼя обовʼязкове", "Невірний телефон"] }, 400),
  );

  await expect(apiFetch("/api/guests")).rejects.toThrow("Імʼя обовʼязкове, Невірний телефон");
  expect(useToastStore.getState().items).toHaveLength(0);

  await expect(apiFetch("/api/guests", { method: "POST", body: "{}" })).rejects.toThrow();
  expect(useToastStore.getState().items[0]).toMatchObject({ tone: "error" });
});

test("без мережі — зрозуміла помилка", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));

  await expect(apiFetch("/api/guests")).rejects.toThrow("Немає звʼязку з сервером");
});

// RN 0.88: нативний fetch без мережі кидає звичайний Error, а не TypeError (крок 2.2a).
const RN_OFFLINE = "fetch failed: java.net.ConnectException: Failed to connect to /10.0.2.2:3001";

test("без мережі (помилка RN 0.88) — зрозуміла помилка", async () => {
  fetchMock.mockRejectedValueOnce(new Error(RN_OFFLINE));

  await expect(apiFetch("/api/guests")).rejects.toThrow("Немає звʼязку з сервером");
});

test("рефреш без мережі не розлогінює", async () => {
  fetchMock.mockResolvedValueOnce(json({ message: "Unauthorized" }, 401)).mockRejectedValueOnce(new Error(RN_OFFLINE));

  await expect(apiFetch("/api/guests")).rejects.toThrow();
  expect(useAuthStore.getState().user).toEqual(user);
  expect(useAuthStore.getState().refreshToken).toBe("refresh-1");
});
