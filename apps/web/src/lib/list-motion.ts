/**
 * Анімація змін у списку (кроки 8 docs/web-motion-premium-plan.md):
 *   додали один рядок     → він з'являється (fade + підйом), сусіди з'їжджають
 *   видалили один рядок   → його копія гасне на місці, сусіди під'їжджають
 *   рядки переставились   → перелітають на нові місця (FLIP)
 * Масові зміни (фільтр, пошук, «Показати ще», перше завантаження) — без анімації:
 * там додається/зникає більше одного рядка, і рух лише заважав би.
 *
 * Лише transform/opacity через Web Animations API, нічого не міняє в стилях React.
 */

type Snapshot = WeakMap<Element, number>;

const ENTER_MS = 240; // --motion-duration-slow
const EXIT_MS = 140; // --motion-duration-exit
const MOVE_MS = 380; // --motion-duration-spring-settle
const FALLBACK_EASE = "cubic-bezier(0.05, 0.7, 0.1, 1)"; // --motion-ease-enter

function cssVar(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function animate(el: Element, keyframes: Keyframe[], duration: number, easing: string) {
  try {
    return el.animate(keyframes, { duration, easing });
  } catch {
    // Старий браузер без linear() у WAAPI
    return el.animate(keyframes, { duration, easing: FALLBACK_EASE });
  }
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export function observeListChanges(list: HTMLElement) {
  if (typeof MutationObserver === "undefined" || typeof list.animate !== "function") {
    return () => undefined;
  }

  // Список — offsetParent для рядків: offsetTop тоді рахується від нього (а не від
  // предка, над яким може змінитися банер чи прогрес) і не враховує translate
  // рядків, що саме їдуть.
  if (getComputedStyle(list).position === "static") list.style.position = "relative";
  const topIn = (child: Element) => (child as HTMLElement).offsetTop;

  let positions: Snapshot = new WeakMap();
  const snapshot = () => {
    positions = new WeakMap();
    for (const child of Array.from(list.children)) {
      positions.set(child, topIn(child));
    }
  };

  const flipSiblings = (skip: Element | null) => {
    const spring = cssVar("--motion-spring", FALLBACK_EASE);
    const limit = window.innerHeight * 1.5;
    for (const child of Array.from(list.children)) {
      if (child === skip || child.classList.contains("motion-list-ghost")) continue;
      const before = positions.get(child);
      if (before == null) continue;
      const delta = Math.round(before - topIn(child));
      if (!delta || Math.abs(delta) > limit) continue;
      animate(child, [{ translate: `0 ${delta}px` }, { translate: "0 0" }], MOVE_MS, spring);
    }
  };

  const enter = (el: Element) => {
    animate(
      el,
      [
        { opacity: 0, translate: `0 ${cssVar("--motion-shift", "6px")}` },
        { opacity: 1, translate: "0 0" },
      ],
      ENTER_MS,
      cssVar("--motion-ease-enter", FALLBACK_EASE),
    );
  };

  const exitGhost = (el: HTMLElement, top: number) => {
    el.classList.add("motion-list-ghost");
    Object.assign(el.style, {
      position: "absolute",
      top: `${top}px`,
      left: "0",
      right: "0",
      margin: "0",
      pointerEvents: "none",
      zIndex: "0",
    });
    el.setAttribute("aria-hidden", "true");
    list.appendChild(el);
    const anim = animate(
      el,
      [
        { opacity: 1, scale: "1" },
        { opacity: 0, scale: "0.98" },
      ],
      EXIT_MS,
      cssVar("--motion-ease-exit", "ease-in"),
    );
    anim.onfinish = () => el.remove();
  };

  let ignoreOwn = false;
  const observer = new MutationObserver((records) => {
    if (ignoreOwn) return;
    const added = new Set<Element>();
    const removed = new Set<Element>();
    for (const record of records) {
      record.addedNodes.forEach((n) => n instanceof Element && added.add(n));
      record.removedNodes.forEach((n) => n instanceof Element && removed.add(n));
    }
    const moved = [...added].filter((n) => removed.has(n));
    moved.forEach((n) => {
      added.delete(n);
      removed.delete(n);
    });
    for (const n of [...added, ...removed]) {
      if (n.classList.contains("motion-list-ghost")) {
        added.delete(n);
        removed.delete(n);
      }
    }

    const quiet =
      prefersReducedMotion() ||
      list.classList.contains("motion-stagger") ||
      added.size > 1 ||
      removed.size > 1 ||
      (added.size === 1 && removed.size === 1);

    if (!quiet) {
      if (added.size === 1) {
        const [el] = added;
        enter(el);
        flipSiblings(el);
      } else if (removed.size === 1) {
        const [el] = removed;
        const top = positions.get(el);
        if (top != null && el instanceof HTMLElement) {
          ignoreOwn = true;
          exitGhost(el, top);
          // Записи про власну копію приходять асинхронно — скидаємо їх.
          observer.takeRecords();
          ignoreOwn = false;
        }
        flipSiblings(null);
      } else if (moved.length) {
        flipSiblings(null);
      }
    }
    snapshot();
  });

  snapshot();
  observer.observe(list, { childList: true });
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => snapshot());
  resize?.observe(list);

  return () => {
    observer.disconnect();
    resize?.disconnect();
  };
}
