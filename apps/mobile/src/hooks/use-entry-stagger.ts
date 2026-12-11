// Рядки списку під'їжджають по одному (riseIn + listRise) — але не щоразу, щоб апка не
// «блимала» анімацією на кожному відкритті екрана:
// - перший показ цього списку за запуск апки (навіть якщо дані з кешу);
// - або дані щойно прийшли з мережі на очах у користувача.
// Лише на першу появу: рядки, що домонтовуються при прокрутці, не анімуються.
// Читати `.current` у renderItem, як ref.
import { useEffect, useRef, useState } from "react";

type QueryLike = { data: unknown; isFetchedAfterMount: boolean };

/** Списки, що вже показали хвилю за цей запуск апки. */
const shownThisLaunch = new Set<string>();

export function useEntryStagger({ data, isFetchedAfterMount }: QueryLike, listKey: string) {
  const hasData = data !== undefined;
  // Рішення — у момент, коли дані зʼявились уперше.
  const [animate, setAnimate] = useState<boolean | null>(null);
  if (animate === null && hasData) setAnimate(isFetchedAfterMount || !shownThisLaunch.has(listKey));

  const firstAppearance = useRef(true);
  useEffect(() => {
    if (!hasData) return;
    firstAppearance.current = false;
    shownThisLaunch.add(listKey);
  }, [hasData, listKey]);

  return {
    get current() {
      return firstAppearance.current && animate === true;
    },
  };
}
