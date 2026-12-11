// Рядки списку під'їжджають по одному (riseIn + listRise) — але не щоразу, щоб апка не
// «блимала» анімацією на кожному відкритті екрана:
// - перший показ цього списку за запуск апки (навіть якщо дані з кешу);
// - або дані щойно прийшли з мережі на очах у користувача.
// Хвиля дозволена коротке вікно після появи даних, а не один рендер: FlashList спершу малює
// рядки невидимо (вимір), потім показує — прапорець не має згаснути між цими проходами.
// Рядки, що домонтовуються пізніше (прокрутка, новий гість), не анімуються.
// Читати `.current` у renderItem.
import { useEffect, useState } from "react";

type QueryLike = { data: unknown; isFetchedAfterMount: boolean };

/** Скільки після появи даних нові рядки ще можуть іти хвилею. */
const ENTRY_WINDOW_MS = 1000;

/** Списки, що вже показали хвилю за цей запуск апки. */
const shownThisLaunch = new Set<string>();

export function useEntryStagger({ data, isFetchedAfterMount }: QueryLike, listKey: string) {
  const hasData = data !== undefined;
  // Рішення — у момент, коли дані зʼявились уперше.
  const [animate, setAnimate] = useState<boolean | null>(null);
  if (animate === null && hasData) setAnimate(isFetchedAfterMount || !shownThisLaunch.has(listKey));

  useEffect(() => {
    if (!animate) return;
    shownThisLaunch.add(listKey);
    const timer = setTimeout(() => setAnimate(false), ENTRY_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [animate, listKey]);

  return { current: animate === true };
}
