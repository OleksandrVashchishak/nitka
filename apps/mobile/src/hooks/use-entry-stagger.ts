// Stagger появи списку — лише коли дані прийшли з мережі на очах у користувача. Якщо вони
// вже були в кеші (диск чи памʼять), список показуємо одразу: інакше апка «блимає»
// анімацією на кожному відкритті екрана. Також лише на першу появу: рядки, що домонтовуються
// при прокрутці, не анімуються. Читати `.current` у renderItem, як ref.
import { useEffect, useRef, useState } from "react";

type QueryLike = { data: unknown; isFetchedAfterMount: boolean };

export function useEntryStagger({ data, isFetchedAfterMount }: QueryLike) {
  const hasData = data !== undefined;
  // Рішення — у момент, коли дані зʼявились уперше: з мережі після монтування чи з кешу.
  const [fromNetwork, setFromNetwork] = useState<boolean | null>(null);
  if (fromNetwork === null && hasData) setFromNetwork(isFetchedAfterMount);

  const firstAppearance = useRef(true);
  useEffect(() => {
    if (hasData) firstAppearance.current = false;
  }, [hasData]);

  return {
    get current() {
      return firstAppearance.current && fromNetwork === true;
    },
  };
}
