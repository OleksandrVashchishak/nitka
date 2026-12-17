"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { setupPrefooterBurst } from "./prefooter-burst";
import { MOBILE_SHOT_IDS, SHOTS } from "./shots";
import "@/styles/landing/prefooter.scss";

const MOBILE_ID_SET = new Set<number>(MOBILE_SHOT_IDS);

export function Prefooter() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    return setupPrefooterBurst({ section, stage });
  }, []);

  return (
    <section
      ref={sectionRef}
      className="prefooter"
      aria-label="Почати з fata.studio"
    >
      <div ref={stageRef} className="prefooter__stage">
        <div className="prefooter__content">
          <h2 className="prefooter__title">
            З fata.studio
            <br className="prefooter__br prefooter__br--m" />{" "}
            всі ці речі
            <br className="prefooter__br prefooter__br--d" />{" "}
            простіше і
            <br className="prefooter__br prefooter__br--m" />{" "}
            безкоштовно
          </h2>
          <Button href="/register" tone="accent" size="l" className="prefooter__btn">
            Розпочати безкоштовно
          </Button>
        </div>

        <div className="prefooter__collage" aria-hidden>
          {SHOTS.map((shot) => (
            <div
              key={shot.id}
              className={`prefooter__image prefooter__image--${shot.id}${
                MOBILE_ID_SET.has(shot.id) ? " prefooter__image--mobile" : ""
              }`}
            >
              <Image
                src={shot.src}
                alt=""
                fill
                sizes="(max-width: 639px) 30vw, 14vw"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
