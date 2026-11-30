"use client";

import { useEffect, useRef, type ReactNode } from "react";

/* Ті самі селектори, що й у styles/wedding-site/blocks/_wsite-motion.scss (там вони ховають елементи до появи). */
const TEXT =
  'section :is(h2, h3, p, li, [class*="countdown__unit"]):not(:is(li, [class*="countdown__unit"]) *):not([class*="countdown__value"])';
const IMG = "section img:not([class*='logo'])";
const SVG = "section svg";
const TARGETS = `${TEXT}, ${IMG}, ${SVG}`;

const STEP = 90;
const MAX_STAGGER = 4;
const PARALLAX = 16;

/** Оживляє публічний сайт: поява блоків, фото, декору при скролі + легкий parallax. */
export function WsiteMotion({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled) {
      if (root) root.dataset.motion = "off";
      return;
    }
    // Превʼю в редакторі рендериться порталом в iframe: працюємо з вікном, якому належить елемент
    const win = root.ownerDocument.defaultView ?? window;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      root.dataset.motion = "off";
      return;
    }

    const seen = new WeakSet<Element>();
    const parallax = new Set<HTMLElement>();
    const pending = new Set<HTMLElement>();

    function onHit(entries: IntersectionObserverEntry[], obs: IntersectionObserver) {
      const hit = entries
        .filter((e) => e.isIntersecting)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left,
        );
      hit.forEach((entry, i) => {
        const el = entry.target as HTMLElement;
        el.style.setProperty("--rv-d", `${Math.min(i, MAX_STAGGER) * STEP}ms`);
        el.classList.add("is-in");
        pending.delete(el);
        obs.unobserve(el);
      });
    }

    // Поріг 0: великі або частково поза екраном елементи (орнаменти, фото) теж мають зʼявитись
    const io = new win.IntersectionObserver(onHit, {
      threshold: 0,
      rootMargin: "0px 0px -8% 0px",
    });

    // Фото в прихованому стані майже повністю обрізані clip-path, тому поріг — «торкнулось»
    const imgIo = new win.IntersectionObserver(onHit, {
      threshold: 0,
      rootMargin: "0px 0px -12% 0px",
    });

    const pio = new win.IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (e.isIntersecting) parallax.add(el);
        else parallax.delete(el);
      }
      schedule();
    });

    let raf = 0;
    function schedule() {
      if (raf) return;
      raf = win.requestAnimationFrame(() => {
        raf = 0;
        const vh = win.innerHeight;
        const amp = win.innerWidth < 768 ? PARALLAX / 2 : PARALLAX;
        // Швидкий скрол / перехід по якорю: елементи, які вже лишились вище вʼюпорта, показуємо одразу
        // Дно сторінки: нижні 8% вʼюпорта недосяжні для observer — показуємо все, що вже видно
        const atEnd =
          win.scrollY + vh >= root!.ownerDocument.documentElement.scrollHeight - 2;
        pending.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || (atEnd && r.top < vh && r.bottom > 0)) {
            el.classList.add("is-in");
            pending.delete(el);
          }
        });
        parallax.forEach((el) => {
          const r = el.getBoundingClientRect();
          const k = (r.top + r.height / 2 - vh / 2) / vh;
          const y = Math.max(-1, Math.min(1, k)) * -amp;
          el.style.setProperty("--py", `${y.toFixed(1)}px`);
        });
      });
    }

    function scan() {
      root!.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        pending.add(el);
        (el.tagName === "IMG" ? imgIo : io).observe(el);
        if (
          el.tagName === "IMG" &&
          !el.closest('[class*="__frame"], [class*="__stage"]')
        ) {
          pio.observe(el);
        }
      });
    }

    root.dataset.motion = "on";
    scan();
    schedule(); // сторінка могла відкритись уже прокрученою (відновлення позиції)
    win.addEventListener("scroll", schedule, { passive: true });
    win.addEventListener("resize", schedule);

    // Редактор перемальовує вміст: нові елементи теж мають зʼявлятись
    const mo = new MutationObserver(() => {
      scan();
      schedule();
    });
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      imgIo.disconnect();
      pio.disconnect();
      mo.disconnect();
      win.removeEventListener("scroll", schedule);
      win.removeEventListener("resize", schedule);
      if (raf) win.cancelAnimationFrame(raf);
    };
  }, [enabled]);

  return (
    <div ref={ref} className="wsite-motion" data-motion={enabled ? "init" : "off"}>
      <noscript>
        <style>{`.wsite-motion *{opacity:1!important;translate:none!important;scale:none!important;clip-path:none!important;animation:none!important}.wsite-motion path{stroke-dasharray:none!important}`}</style>
      </noscript>
      {children}
    </div>
  );
}
