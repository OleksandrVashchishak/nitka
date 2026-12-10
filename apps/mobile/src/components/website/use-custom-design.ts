// «Кастомний дизайн» на сервері не зберігається (у сайту лишається остання тема), тож вибір і заявку
// пам'ятаємо в сховищі апки для кожного сайту. Дашборд показує фото кастомного дизайну, поки пара
// не обере іншу тему, а після заявки — картку «Заявку надіслано».
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { getItem, setItem } from "@/lib/storage";

export type CustomDesign = { chosen: boolean; requestedAt: string | null };

const EMPTY: CustomDesign = { chosen: false, requestedAt: null };

// SecureStore дозволяє в ключах лише літери, цифри та «.-_».
function storageKey(siteId: string) {
  return `fata.website.custom-design.${siteId.replace(/[^\w.-]/g, "_")}`;
}

export function parseCustomDesign(raw: string | null): CustomDesign {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return EMPTY;
    const chosen = "chosen" in value && value.chosen === true;
    const requestedAt = "requestedAt" in value && typeof value.requestedAt === "string" ? value.requestedAt : null;
    return { chosen, requestedAt };
  } catch {
    return EMPTY;
  }
}

/** Стан для сайту `siteId` (порожній рядок — сайту ще немає) і дії, що його змінюють. */
export function useCustomDesign(siteId: string) {
  const client = useQueryClient();
  const queryKey = ["custom-design", siteId] as const;
  const { data } = useQuery({
    queryKey,
    queryFn: async () => parseCustomDesign(await getItem(storageKey(siteId))),
    enabled: Boolean(siteId),
    staleTime: Infinity,
  });
  const state = data ?? EMPTY;

  function save(next: CustomDesign) {
    client.setQueryData(queryKey, next);
    void setItem(storageKey(siteId), JSON.stringify(next));
  }

  return {
    ...state,
    /** Обрали кастомний (true) або тему (false). Заявка лишається в пам'яті. */
    choose: (chosen: boolean) => save({ ...state, chosen }),
    markRequested: () => save({ chosen: true, requestedAt: new Date().toISOString() }),
  };
}
