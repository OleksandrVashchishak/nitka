"use client";

import { useEffect, useRef } from "react";

/**
 * Луп-відео в hero сервісної сторінки (як GIF, але легше).
 * Без звуку, грає саме; на паузі, коли поза екраном або в «зменшеному русі» —
 * тоді видно постер (перший кадр).
 */
export function ServiceHeroVideo({
  src,
  poster,
  label,
}: {
  src: string;
  poster: string;
  label: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;

    function sync() {
      if (!video) return;
      if (visible && !mq.matches) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(video);
    mq.addEventListener("change", sync);
    sync();
    return () => {
      io.disconnect();
      mq.removeEventListener("change", sync);
    };
  }, []);

  return (
    <video
      ref={ref}
      className="fata-service-hero__video"
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      aria-label={label}
    />
  );
}
