"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { setupPrefooterFlight } from "./prefooter-flight";
import { MOBILE_SHOT_IDS, SHOTS } from "./shots";
import "@/styles/landing/prefooter.scss";

const MOBILE_ID_SET = new Set<number>(MOBILE_SHOT_IDS);

const FLIGHT_MQ = "(prefers-reduced-motion: no-preference)";

function usePrefersFlight(): boolean {
  const [flight, setFlight] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(FLIGHT_MQ);
    const sync = () => setFlight(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return flight;
}

/** still — статичний варіант для блогу: без прольоту, а на телефоні без фото. */
export function Prefooter({ still = false }: { still?: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const collageRef = useRef<HTMLDivElement>(null);
  const prefersFlight = usePrefersFlight();
  const flight = prefersFlight && !still;

  useEffect(() => {
    if (!flight) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const content = contentRef.current;
    const collage = collageRef.current;
    if (!section || !stage || !content || !collage) return;
    return setupPrefooterFlight({ section, stage, content, collage });
  }, [flight]);

  return (
    <section
      ref={sectionRef}
      className={`prefooter${flight ? " prefooter--flight" : ""}${
        still ? " prefooter--still" : ""
      }`}
      aria-label="Почати з fata.studio"
    >
      {/* Outside the scaled artboard: text and button keep their real sizes */}
      <div ref={contentRef} className="prefooter__content">
        <h2 className="prefooter__title">
          З fata.studio
          <br className="prefooter__br prefooter__br--m" />{" "}
          всі ці речі
          <br className="prefooter__br prefooter__br--d" />{" "}
          простіше
          <br className="prefooter__br prefooter__br--m" />{" "}
          і безкоштовно
        </h2>
        <Button href="/register" tone="accent" size="l" className="prefooter__btn">
          Розпочати безкоштовно
        </Button>
      </div>

      <div ref={stageRef} className="prefooter__stage">
        <div ref={collageRef} className="prefooter__collage" aria-hidden>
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
