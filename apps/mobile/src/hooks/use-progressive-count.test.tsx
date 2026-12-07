import { act, renderHook } from "@testing-library/react-native";

import { useProgressiveCount } from "@/hooks/use-progressive-count";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

test("спершу перша порція, далі росте кадр за кадром до всього списку", async () => {
  const { result } = await renderHook(() => useProgressiveCount(100, 24, 30));
  expect(result.current).toBe(24);

  await act(async () => {
    jest.advanceTimersByTime(16);
  });
  expect(result.current).toBe(54);

  for (let frame = 0; frame < 5; frame += 1) {
    await act(async () => {
      jest.advanceTimersByTime(16);
    });
  }
  expect(result.current).toBe(100);
});

test("короткий список — увесь одразу", async () => {
  const { result } = await renderHook(() => useProgressiveCount(10));
  expect(result.current).toBe(10);
});
