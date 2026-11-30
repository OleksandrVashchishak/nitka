"use client";

import { useEffect, useState } from "react";
import { FashionStar } from "@/components/wedding-site/fashion/fashion-star";
import {
  diffParts,
  type CountdownParts,
} from "@/components/wedding-site/sections/wsite-countdown";

type Props = {
  target: Date;
};

export function WsiteFaCountdown({ target }: Props) {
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
    <section className="wsite-fa-countdown">
      <FashionStar className="wsite-fa-countdown__star" />
      <div className="wsite-fa-countdown__grid">
        {items.map(([value, label]) => (
          <div key={label} className="wsite-fa-countdown__unit">
            <p key={value} suppressHydrationWarning className="wsite-fa-countdown__value">{value}</p>
            <p className="wsite-fa-countdown__label">({label})</p>
          </div>
        ))}
      </div>
      <div className="wsite-fa-countdown__title-wrap">
        <h2 className="wsite-fa-countdown__title">До нашого дня</h2>
      </div>
    </section>
  );
}
