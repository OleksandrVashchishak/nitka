"use client";

import { useEffect, useState } from "react";
import { GentleDivider } from "@/components/wedding-site/gentle/gentle-flourish";
import {
  diffParts,
  type CountdownParts,
} from "@/components/wedding-site/sections/wsite-countdown";

type Props = {
  target: Date;
};

export function WsiteGenCountdown({ target }: Props) {
  const [parts, setParts] = useState<CountdownParts>(() => diffParts(target));

  useEffect(() => {
    setParts(diffParts(target));
    const id = window.setInterval(() => setParts(diffParts(target)), 1000);
    return () => window.clearInterval(id);
  }, [target]);

  const items: Array<[string, string]> = [
    [parts.days, "днів"],
    [parts.hours, "годин"],
    [parts.minutes, "хвилини"],
    [parts.seconds, "секунд"],
  ];

  return (
    <section className="wsite-gen-countdown">
      <h2 className="wsite-gen__title wsite-gen-countdown__title">
        До <span className="wsite-gen__script">нашого</span> дня
      </h2>
      <div className="wsite-gen-countdown__grid">
        {items.map(([value, label]) => (
          <div key={label} className="wsite-gen-countdown__unit">
            <p key={value} suppressHydrationWarning className="wsite-gen-countdown__value">{value}</p>
            <p className="wsite-gen-countdown__label">{label}</p>
          </div>
        ))}
      </div>
      <GentleDivider className="wsite-gen__divider" />
    </section>
  );
}
