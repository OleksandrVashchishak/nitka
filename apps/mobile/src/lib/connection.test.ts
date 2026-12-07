import { onlineManager } from "@tanstack/react-query";

import { apiFetch } from "@/lib/client-api";
import { markOffline, markOnline } from "@/lib/connection";

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  jest.useFakeTimers();
  fetchMock = jest.spyOn(globalThis, "fetch");
});

afterEach(() => {
  markOnline();
  fetchMock.mockRestore();
  jest.useRealTimers();
});

test("запит не дійшов до сервера → офлайн; будь-яка відповідь → знову онлайн", async () => {
  fetchMock.mockRejectedValueOnce(new Error("fetch failed: connection refused"));
  await expect(apiFetch("/api/guests")).rejects.toThrow("Немає звʼязку з сервером");
  expect(onlineManager.isOnline()).toBe(false);

  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ message: "Not found" }), { status: 404 }));
  await expect(apiFetch("/api/guests")).rejects.toThrow("Not found");
  expect(onlineManager.isOnline()).toBe(true);
});

test("поки офлайн — сервер пробуємо раз на 5 с, відповідь повертає онлайн", async () => {
  markOffline();
  fetchMock.mockRejectedValueOnce(new Error("fetch failed")).mockResolvedValueOnce(new Response(null, { status: 404 }));

  await jest.advanceTimersByTimeAsync(5_000);
  expect(onlineManager.isOnline()).toBe(false);

  await jest.advanceTimersByTimeAsync(5_000);
  expect(onlineManager.isOnline()).toBe(true);
  expect(fetchMock).toHaveBeenCalledTimes(2);

  await jest.advanceTimersByTimeAsync(10_000);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
