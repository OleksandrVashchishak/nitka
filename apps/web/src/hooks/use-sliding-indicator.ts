"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * «Пігулка», що їде до активного пункту (сайдбар, фільтри, сегменти).
 *
 * Контейнер — `position: relative`, усередині один `<span ref={indicatorRef}
 * className="motion-indicator" />` і пункти з класом `.is-active` на активному.
 * Хук міряє активний пункт і ставить індикатору translate + розмір.
 * Перша поява — без анімації (індикатор одразу на місці), далі їде пружиною
 * (`--motion-spring`, стилі `.motion-indicator` у ui/_motion.scss).
 *
 * `memoryKey` — для меню, що перемонтовується при переході (сайдбар: у кожного
 * розділу свій layout). Остання позиція запам'ятовується, і новий індикатор
 * стартує з неї, а потім доїжджає до нового активного пункту.
 */
type Box = { x: number; y: number; w: number; h: number };
const lastBoxes = new Map<string, Box>();

export function useSlidingIndicator<T extends HTMLElement = HTMLElement>(
  activeKey: unknown,
  activeSelector = ":scope > .is-active",
  memoryKey?: string,
) {
  const containerRef = useRef<T>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const indicator = indicatorRef.current;
    if (!container || !indicator) return;

    const apply = (box: Box) => {
      indicator.style.translate = `${box.x}px ${box.y}px`;
      indicator.style.width = `${box.w}px`;
      indicator.style.height = `${box.h}px`;
    };

    let frame = 0;
    const place = () => {
      const active = container.querySelector<HTMLElement>(activeSelector);
      if (!active) {
        indicator.removeAttribute("data-visible");
        indicator.removeAttribute("data-ready");
        return;
      }
      const box: Box = {
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
      };
      if (indicator.hasAttribute("data-visible")) {
        apply(box);
        return;
      }
      // Перша поява: стаємо туди, де індикатор був до перемонтування (або одразу
      // на місце), і вмикаємо переходи з наступного кадру.
      const from = memoryKey ? lastBoxesBefore : undefined;
      apply(from ?? box);
      indicator.setAttribute("data-visible", "");
      frame = requestAnimationFrame(() => {
        indicator.setAttribute("data-ready", "");
        if (from) frame = requestAnimationFrame(() => apply(box));
      });
    };

    const lastBoxesBefore = memoryKey ? lastBoxes.get(memoryKey) : undefined;
    // Спершу data-indicator (дає position: relative), інакше offsetTop/Left
    // міряються від іншого предка.
    container.setAttribute("data-indicator", "");
    place();

    // Перший виклик ResizeObserver приходить одразу після observe() — пропускаємо,
    // інакше він «телепортує» індикатор посеред доїзду з попередньої позиції.
    let skipFirstResize = true;
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (skipFirstResize) {
              skipFirstResize = false;
              return;
            }
            place();
          });
    observer?.observe(container);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      // Перебили першу появу (StrictMode у dev монтує ефект двічі): наступний
      // запуск має знову пройти «першу появу» з доїздом, а не стрибнути.
      if (!indicator.hasAttribute("data-ready")) indicator.removeAttribute("data-visible");
      // Запам'ятовуємо, де індикатор реально стоїть зараз: при переході старе меню
      // встигає отримати новий шлях і поїхати, тож «ціль» ще не те, що видно.
      if (memoryKey && indicator.hasAttribute("data-visible")) {
        const style = getComputedStyle(indicator);
        const [x = 0, y = 0] = style.translate.split(" ").map((v) => parseFloat(v) || 0);
        lastBoxes.set(memoryKey, {
          x,
          y,
          w: parseFloat(style.width) || indicator.offsetWidth,
          h: parseFloat(style.height) || indicator.offsetHeight,
        });
      }
    };
  }, [activeKey, activeSelector, memoryKey]);

  return { containerRef, indicatorRef };
}
