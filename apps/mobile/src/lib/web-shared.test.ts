// Крок 0.4: веб-логіка імпортується в мобілку без копіювання, а веб-шари
// ходять у мобільний client-api.
import { getGuestList, type GuestListResponse } from "@/lib/guests-api";
import { pluralTasks } from "@/lib/smart-planning";
import { toast, useToastStore } from "@/lib/toast";

afterEach(() => {
  jest.restoreAllMocks();
  useToastStore.getState().clear();
});

test("чиста логіка з вебу працює в мобілці", () => {
  expect(pluralTasks(1)).toBe("завдання");
  expect(pluralTasks(5)).toBe("завдань");
});

test("guests-api іде через мобільний client-api", async () => {
  const body: Pick<GuestListResponse, "guests"> = { guests: [] };
  const fetchMock = jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status: 200 }));

  await expect(getGuestList()).resolves.toEqual(body);
  expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/guests$/);
});

test("toast з вебу спільний для мобілки", () => {
  toast.error("Помилка");
  expect(useToastStore.getState().items[0]).toMatchObject({ tone: "error", title: "Помилка" });
});
