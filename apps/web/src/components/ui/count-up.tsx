"use client";

import { useCountUp } from "@/hooks/use-count-up";

type CountUpProps = {
  value: number;
  /** Форматує вже округлене проміжне значення */
  format?: (value: number) => string;
};

/** Число, що «докручується» до значення (див. useCountUp). */
export function CountUp({ value, format = String }: CountUpProps) {
  const display = useCountUp(value);
  return <span className="motion-number">{format(Math.round(display))}</span>;
}
