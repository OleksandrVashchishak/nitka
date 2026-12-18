"use client";

import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAuthStore } from "@/lib/auth-store";
import { getHomePath } from "@/lib/routes";
import { AppPhone } from "@/components/landing/app-phone";
import { MobileAppSection } from "@/components/landing/mobile-app-section";
import { Prefooter } from "@/components/landing/prefooter/Prefooter";
import { useHomeSmoothScroll } from "@/components/landing/smooth-scroll";
import { Button } from "@/components/ui/button";
import "@/styles/landing/hero.scss";
import "@/styles/landing/rest.scss";

gsap.registerPlugin(ScrollTrigger);

const DARK_ROWS = [
  {
    photo: "/landing/compare-1.jpg",
    beforeTitle: "Таблиці excel",
    beforeText: <>“треба зробити”<br /> списки в телеграмі і в нотатках</>,
    afterTitle: "Спільний чекліст",
    afterText:
      "і дашборд із миттєвим синхроном для двох з будь якого девайсу",
  },
  {
    photo: "/landing/compare-2.jpg",
    beforeTitle: "Обдзвони, напиши",
    beforeText: <>100 гостей<br /> “ти не знаєш, чи буде він з +1?”<br /> “а ти вніс того свого дядька в список?”</>,
    afterTitle: "Список гостей і сайт-запрошення",
    afterText:
      "гості з +1 і дітьми в одному списку, а сайт із локацією, дрес-кодом і таймлайном дня — за 10 хвилин",
  },
];

const LIGHT_ROWS = [
  {
    photo: "/landing/compare-3.jpg",
    beforeTitle: "Завдатки і плутанина",
    beforeText: <>в гривні та валюті<br /> «куди поділися 1000$ з бюджету?»</>,
    afterTitle: "Прозорий трекінг витрат,",
    afterText: "авансів і залишків підрядникам у гривні чи доларах",
  },
  {
    photo: "/landing/compare-1.jpg",
    beforeTitle: "«Ти йдеш?» у 40 чатах",
    beforeText: "Скріни відповідей і таблиця в Excel, яка вже застаріла",
    afterTitle: "Список гостей зі статусами",
    afterText: "Хто запрошений, як саме і хто вже відповів — в одному місці",
  },
  {
    photo: "/landing/compare-2.jpg",
    beforeTitle: "Дизайнер за всі гроші світу",
    beforeText: <>&ldquo;Для запрошень, посадкової карти, іменних табличок, правки за $50 в день перед весіллям,<br /> бо “тьотя Віра не прийде”</>,
    afterTitle: "Готові дизайни",
    afterText:
      "Макети друкованих запрошень та іменних карток у два кліки",
  },
];

const FEATURES = [
  {
    n: "01",
    title: "Планування",
    img: "/landing/feat-1.jpg",
    alt: "Рука нареченої з каблучкою на тлі моря",
    points: [
      {
        title: "Персоналізований чекліст та таймлайн",
        text: "Персоналізуйте наш розумний список задач із дедлайнами і просто відмічайте зроблене.",
      },
      {
        title: "План весільного дня",
        text: "Розпишіть ранок нареченої, виїзну церемонію та перший танець по хвилинах.",
      },
    ],
  },
  {
    n: "02",
    title: "Гості, запрошення та зв’язок",
    img: "/landing/feat-2.jpg",
    alt: "Онлайн-запрошення на весілля на екранах двох смартфонів",
    points: [
      {
        title: "Конструктор сайтів-запрошень",
        text: "Зберіть красивий електронний сайт за 10 хвилин. Додайте локацію, дрес-код, таймлайн дня та важливі деталі для гостей.",
      },
      {
        title: "Розумний список гостей",
        text: "Ведіть гостей разом із +1, дітьми та сім’ями. Позначайте, як запросили — телефоном, у Telegram чи Viber, — і бачте, хто вже відповів і скільки людей точно буде.",
      },
    ],
  },
  {
    n: "03",
    title: "Фінанси та підрядники",
    img: "/landing/feat-3.jpg",
    alt: "Скринька для весільних конвертів із квітами та написом «Весілля»",
    points: [
      {
        title: "Бюджет без сюрпризів",
        text: "Фіксуйте заплановані та фактичні витрати. Враховуйте аванси, фіксуйте залишки підрядникам та перемикайтеся між UAH / USD.",
      },
      {
        title: "Підрядники під контролем",
        text: "Ведіть підрядників від першого контакту до вибору: контакти, ціни, аванси й залишки у гривні, доларах чи євро.",
      },
    ],
  },
  {
    n: "04",
    title: "Розсадка та Print Studio",
    img: "/landing/feat-4-site.jpg",
    alt: "Сайт-запрошення fata.studio у дизайні «Ніжний»: Софія & Роман, 12.06.2027",
    browserUrl: "fatastudio.com/w/sofia-roman",
    points: [
      {
        title: "Розсадка гостей",
        text: "Розставте столи на плані залу та розсадіть гостей зі списку. Готовий план збережіть у PDF — для себе, ресторану чи координатора.",
      },
      {
        title: "Готові макети для друку",
        text: "Іменні картки та друковані запрошення без окремого дизайнера. Збережіть PDF, занесіть у найближчу поліграфію — і все готово.",
      },
    ],
  },
];

function FeaturesStack() {
  return (
    <section className="fata-features">
      {FEATURES.map((feature, i) => (
        <article
          key={feature.n}
          className="fata-feature"
          style={{
            zIndex: i + 1,
            top: `calc(var(--fata-header-h) + ${i} * var(--fata-feature-stack-h))`,
          }}
        >
          <div className="fata-shell fata-feature-inner">
            <div className="fata-feature-head">
              <p className="fata-feature-n">{feature.n}</p>
              <h2>{feature.title}</h2>
            </div>
            <div className="fata-feature-main">
              <div className="fata-feature-panel">
                <div className="fata-feature-panel-inner">
                  {feature.points.map((point) => (
                    <p key={point.title} className="fata-feature-point">
                      <strong>{point.title}</strong>
                      <span>{point.text}</span>
                    </p>
                  ))}
                </div>
              </div>
              {"browserUrl" in feature ? (
                <div className="fata-feature-img is-browser">
                  <div className="fata-browser-bar" aria-hidden>
                    <i />
                    <i />
                    <i />
                    <span>{feature.browserUrl}</span>
                  </div>
                  <div className="fata-browser-view">
                    <Image
                      src={feature.img}
                      alt={feature.alt}
                      fill
                      sizes="(max-width: 1023px) 100vw, 390px"
                    />
                  </div>
                </div>
              ) : (
                <div className="fata-feature-img">
                  <Image
                    src={feature.img}
                    alt={feature.alt}
                    fill
                    sizes="(max-width: 1023px) 100vw, 390px"
                  />
                </div>
              )}
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}

/** Ribbon width in px: matches the hairline of the cross, tapering to the tips. */
const SCRIBBLE_MAX_WIDTH = 1.5;
const SCRIBBLE_SAMPLES = 180;

type ScribbleGeometry = {
  left: number;
  top: number;
  width: number;
  height: number;
  ribbon: string;
  spine: string;
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const superellipse = (value: number, roundness: number) =>
  Math.sign(value) * Math.abs(value) ** (2 / roundness);

const formatPoint = ([x, y]: [number, number]) =>
  `${x.toFixed(1)} ${y.toFixed(1)}`;

/**
 * Hand-drawn loop around a text box: a slightly tilted ellipse that goes
 * round once and overshoots, so the end lands just outside the start.
 */
function buildScribble(
  box: { x: number; y: number; w: number; h: number },
  maxRight: number,
) {
  // Narrow phone columns make a tall box: a squarer loop clears its corners.
  const narrow = box.w < 240;
  const roundness = narrow ? 3.2 : 2;
  const padX = narrow ? 10 : clamp(box.w * 0.08, 12, 28);
  const padY = narrow ? 14 : clamp(box.h * 0.14, 12, 22);
  const wantedRx = (box.w / 2) * (narrow ? 1.08 : 1.3) + padX;
  // Near the screen edge: lean into the column gap first, then shrink.
  // 1.06 leaves room for the spiral's overshoot.
  const cx = Math.max(
    box.x + box.w / 2 - 14,
    Math.min(box.x + box.w / 2, maxRight - wantedRx * 1.06),
  );
  const cy = box.y + box.h / 2;
  const rx = Math.max(box.w / 2 + 6, Math.min(wantedRx, (maxRight - cx) / 1.06));
  const ry = (box.h / 2) * (narrow ? 1.16 : 1.28) + padY;
  const tilt = (-2.5 * Math.PI) / 180;
  const startAngle = (-148 * Math.PI) / 180;
  const sweep = Math.PI * 2 * 1.14;

  const spine: [number, number][] = [];
  for (let i = 0; i <= SCRIBBLE_SAMPLES; i += 1) {
    const t = i / SCRIBBLE_SAMPLES;
    const angle = startAngle + sweep * t;
    const spiral = 0.975 + 0.07 * t;
    const wobble = 1 + 0.012 * Math.sin(2 * angle + 0.7);
    const ex = rx * spiral * wobble * superellipse(Math.cos(angle), roundness);
    const ey = ry * spiral * wobble * superellipse(Math.sin(angle), roundness);
    spine.push([
      cx + ex * Math.cos(tilt) - ey * Math.sin(tilt),
      cy + ex * Math.sin(tilt) + ey * Math.cos(tilt),
    ]);
  }

  const left: [number, number][] = [];
  const right: [number, number][] = [];
  spine.forEach(([x, y], i) => {
    const [px, py] = spine[Math.max(0, i - 1)];
    const [nx, ny] = spine[Math.min(spine.length - 1, i + 1)];
    const dx = nx - px;
    const dy = ny - py;
    const len = Math.hypot(dx, dy) || 1;
    const t = i / SCRIBBLE_SAMPLES;
    const taper = clamp(Math.min(t / 0.12, (1 - t) / 0.24), 0, 1);
    const half =
      (SCRIBBLE_MAX_WIDTH * (0.08 + 0.92 * Math.sin((taper * Math.PI) / 2))) / 2;
    left.push([x - (dy / len) * half, y + (dx / len) * half]);
    right.push([x + (dy / len) * half, y - (dx / len) * half]);
  });

  const xs = spine.map(([x]) => x);
  const ys = spine.map(([, y]) => y);
  const margin = 8;
  const minX = Math.min(...xs) - margin;
  const minY = Math.min(...ys) - margin;

  return {
    left: minX,
    top: minY,
    width: Math.max(...xs) + margin - minX,
    height: Math.max(...ys) + margin - minY,
    ribbon: `M${[...left, ...right.reverse()].map(formatPoint).join("L")}Z`,
    spine: `M${spine.map(formatPoint).join("L")}`,
  } satisfies ScribbleGeometry;
}

/** Tight box of the title + copy, in the cell's coordinates. */
function measureCellText(cell: HTMLElement) {
  const title = cell.querySelector<HTMLElement>(".fata-compare-title");
  const copy = cell.querySelector<HTMLElement>(".fata-compare-copy");
  if (!title || !copy) return null;

  const cellLeft = cell.getBoundingClientRect().left;
  const range = document.createRange();
  let minX = Infinity;
  let maxX = -Infinity;
  for (const el of [title, copy]) {
    range.selectNodeContents(el);
    for (const rect of Array.from(range.getClientRects())) {
      if (rect.width < 1) continue;
      minX = Math.min(minX, rect.left - cellLeft);
      maxX = Math.max(maxX, rect.right - cellLeft);
    }
  }
  if (!Number.isFinite(minX)) return null;

  // Vertical extent from layout offsets: the reveal's translateY must not skew it.
  const top = title.offsetTop;
  const bottom = copy.offsetTop + copy.offsetHeight;
  return { x: minX, y: top, w: maxX - minX, h: bottom - top };
}

function Scribble() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [geometry, setGeometry] = useState<ScribbleGeometry | null>(null);
  const maskId = `fata-scribble-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    const cell = svgRef.current?.parentElement;
    if (!cell) return;

    let raf = 0;
    function measure() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!cell) return;
        const box = measureCellText(cell);
        if (!box) return;
        const maxRight =
          document.documentElement.clientWidth -
          cell.getBoundingClientRect().left -
          6;
        setGeometry(buildScribble(box, maxRight));
      });
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(cell);
    document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className="fata-scribble"
      viewBox={
        geometry
          ? `${geometry.left} ${geometry.top} ${geometry.width} ${geometry.height}`
          : undefined
      }
      style={
        geometry
          ? {
              left: geometry.left,
              top: geometry.top,
              width: geometry.width,
              height: geometry.height,
            }
          : undefined
      }
      fill="none"
      aria-hidden
    >
      {geometry ? (
        <>
          <defs>
            <mask
              id={maskId}
              maskUnits="userSpaceOnUse"
              x={geometry.left}
              y={geometry.top}
              width={geometry.width}
              height={geometry.height}
            >
              <path
                className="fata-scribble-reveal"
                d={geometry.spine}
                pathLength={1}
                stroke="#fff"
                strokeWidth={10}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </mask>
          </defs>
          <path d={geometry.ribbon} fill="#FF4200" mask={`url(#${maskId})`} />
        </>
      ) : null}
    </svg>
  );
}

function CrossOut() {
  return (
    <svg
      className="fata-x"
      width={193}
      height={172}
      viewBox="0 0 193 172"
      fill="none"
      aria-hidden
    >
      <path
        className="fata-x-a"
        d="M192.976 4.25879C189.316 5.41789 186.171 7.78296 183.033 9.95297C173.32 17.0054 164.409 25.0982 155.689 33.3184C155.686 33.3213 155.677 33.3303 155.674 33.3333C139.858 49.376 124.483 65.8345 109.352 82.5191C100.55 92.2442 91.8532 102.049 83.3244 112.016C69.3854 128.276 56.1045 145.071 43.5959 162.418C41.3453 165.521 39.1109 168.633 36.8779 171.748C39.2179 168.712 41.554 165.676 43.9 162.646C56.9435 145.702 70.5497 129.241 84.6598 113.172C93.2936 103.322 102.04 93.5784 110.835 83.8616C125.952 67.1913 141.149 50.5871 156.615 34.2449L156.6 34.2598C165.131 25.8821 173.803 17.5868 183.259 10.2584C186.318 7.99828 189.369 5.54116 192.976 4.25879Z"
        fill="#FF4200"
      />
      <path
        className="fata-x-b"
        d="M0 0C2.91712 2.1584 5.78231 4.45246 8.66188 6.67789C14.4616 11.191 20.3051 15.7311 26.1432 20.251C46.243 35.8157 66.4991 51.3148 86.8013 66.6638C102.033 78.1815 117.297 89.6138 132.604 101.014C143.234 109.026 154.071 116.669 164.316 125.045C164.677 125.356 165.039 125.667 165.401 125.977C168.179 128.347 170.981 130.683 173.783 133.021C171.068 130.582 168.348 128.15 165.653 125.692C165.301 125.371 164.95 125.049 164.6 124.727C154.578 115.977 143.966 108.077 133.483 99.8571C118.394 88.1649 103.24 76.5866 88.0075 65.0685C67.7044 49.7189 47.2522 34.4785 26.761 19.4318C20.8094 15.062 14.8361 10.6937 8.89024 6.37417C5.93849 4.2446 2.9965 2.05127 0 0Z"
        fill="#FF4200"
      />
    </svg>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    function onChange() {
      setReduced(mq.matches);
    }
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** ms after a pair starts at which it reaches stage 1..4. */
const COMPARE_STAGE_AT = [0, 400, 900, 1250];
/** The loop takes ~0.75s to draw; the next pair waits for it. */
const COMPARE_PAIR_MS = 2000;

/**
 * 0 idle → 1 before → 2 crossed → 3 after → 4 circled, played once in time
 * (not scrubbed by scroll). A pair starts when it is scrolled to and the
 * previous pair of its group has finished.
 */
function useCompareSequence(
  reduced: boolean,
  canStart: boolean,
  onDone: () => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(0);
  const [reach, setReach] = useState<"none" | "reached" | "passed">("none");
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (reduced) {
      setReach("passed");
      return;
    }
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    function check() {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // Mostly scrolled away upward: nobody is watching it any more, so it
      // finishes at once and stops holding up the pairs below.
      if (rect.bottom < vh * 0.2) {
        setReach("passed");
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      } else if (rect.top < vh * 0.88) {
        setReach((prev) => (prev === "none" ? "reached" : prev));
      }
    }
    function onScroll() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(check);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    check();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduced]);

  useEffect(() => {
    // Scrolled past it (or reduced motion): show the end state, free the queue.
    if (reach === "passed") {
      setStage(4);
      onDoneRef.current();
      return;
    }
    if (reach !== "reached" || !canStart) return;

    const timers = COMPARE_STAGE_AT.map((at, i) =>
      window.setTimeout(() => setStage(i + 1), at),
    );
    timers.push(window.setTimeout(() => onDoneRef.current(), COMPARE_PAIR_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [reach, canStart]);

  return { ref, stage };
}

function useRevealOnScroll<T extends HTMLElement = HTMLElement>(
  reduced: boolean,
  opts?: { rootMargin?: string; minRatio?: number },
) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const rootMargin = opts?.rootMargin ?? "8% 0px 0px 0px";
  const minRatio = opts?.minRatio ?? 0.06;

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting && entry.intersectionRatio > minRatio);
      },
      { threshold: [0, 0.06, 0.15, 0.3, 0.45], rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, rootMargin, minRatio]);

  return { ref, visible };
}

function RevealPhoto({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, visible } = useRevealOnScroll<HTMLDivElement>(reduced);

  return (
    <div
      ref={ref}
      className={[className, "fata-reveal-photo", visible ? "is-in" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

function RevealCompareIntro({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const { ref, visible } = useRevealOnScroll<HTMLHeadingElement>(reduced, {
    // Start later so the rise is seen in-frame, not below the fold.
    rootMargin: "0px 0px -12% 0px",
    minRatio: 0.2,
  });

  return (
    <h2
      ref={ref}
      className={["fata-compare-intro", "fata-reveal-text", visible ? "is-in" : ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </h2>
  );
}

type CompareRow = {
  beforeTitle: string;
  beforeText: ReactNode;
  afterTitle: string;
  afterText: ReactNode;
};

/**
 * All «Було/Стало» pairs on the page share one queue, across groups: a pair
 * starts only after the previous one (in page order) has finished.
 */
const CompareQueueContext = createContext<{
  doneCount: number;
  markDone: (order: number) => void;
}>({ doneCount: Infinity, markDone: () => {} });

function CompareQueue({ children }: { children: ReactNode }) {
  const [doneCount, setDoneCount] = useState(0);
  const markDone = useCallback(
    (order: number) => setDoneCount((count) => Math.max(count, order + 1)),
    [],
  );
  const value = useMemo(() => ({ doneCount, markDone }), [doneCount, markDone]);
  return (
    <CompareQueueContext.Provider value={value}>
      {children}
    </CompareQueueContext.Provider>
  );
}

/** A group of pairs; `first` is the queue position of its first pair. */
function ComparePairs({
  rows,
  first,
  className,
}: {
  rows: CompareRow[];
  first: number;
  className?: string;
}) {
  const { doneCount, markDone } = useContext(CompareQueueContext);

  return (
    <div className={["fata-sec2-pairs", className].filter(Boolean).join(" ")}>
      {rows.map((row, i) => (
        <ComparePair
          key={row.afterTitle}
          row={row}
          canStart={doneCount >= first + i}
          onDone={() => markDone(first + i)}
        />
      ))}
    </div>
  );
}

function ComparePair({
  row,
  canStart,
  onDone,
}: {
  row: CompareRow;
  canStart: boolean;
  onDone: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const { ref, stage } = useCompareSequence(reduced, canStart, onDone);

  return (
    <div
      ref={ref}
      className={[
        "fata-compare-pair",
        stage >= 1 ? "is-before-in" : "",
        stage >= 2 ? "is-crossed" : "",
        stage >= 3 ? "is-after-in" : "",
        stage >= 4 ? "is-circled" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="fata-compare-cell fata-compare-cell--before">
        <CrossOut />
        <p className="fata-kicker">Було</p>
        <p className="fata-compare-title">{row.beforeTitle}</p>
        <p className="fata-compare-copy">{row.beforeText}</p>
      </div>
      <div className="fata-compare-rule" />
      <div className="fata-compare-cell fata-compare-cell--after">
        <Scribble />
        <p className="fata-kicker">Стало</p>
        <h3 className="fata-compare-title">{row.afterTitle}</h3>
        <p className="fata-compare-copy">{row.afterText}</p>
      </div>
    </div>
  );
}

function HeroCta({ className }: { className: string }) {
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const loggedIn = Boolean(hydrated && user);

  return (
    <Button
      href={loggedIn && user ? getHomePath(user.role) : "/register"}
      tone="light"
      size="l"
      className={className}
    >
      {loggedIn ? "Кабінет" : "Розпочати"}
    </Button>
  );
}

function HeroArtboard() {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const photoMediaRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const tagline = section.querySelector(".fata-tagline");
          const titleYou = section.querySelector(".fata-title-you");
          const titleFill = section.querySelector(".fata-title-fill");
          const titleSans = section.querySelector(".fata-title-sans");
          const desc = section.querySelector(".fata-desc");
          const cta = section.querySelector(".fata-cta");
          const text = textRef.current;
          const photo = photoRef.current;
          const photoMedia = photoMediaRef.current;
          const phone = phoneRef.current;
          const phoneMedia = phone?.firstElementChild;
          if (
            !tagline ||
            !titleYou ||
            !titleFill ||
            !titleSans ||
            !desc ||
            !cta ||
            !text ||
            !photo ||
            !photoMedia ||
            !phone ||
            !phoneMedia
          ) {
            return;
          }

          const textBits = [tagline, titleYou, titleFill, titleSans, desc, cta];

          gsap.set(textBits, { opacity: 0, y: 36 });
          gsap.set(photoMedia, {
            opacity: 0,
            x: 72,
            scale: 1.06,
            transformOrigin: "50% 60%",
            force3D: true,
          });
          // Телефон — другий шар: виїжджає слідом за фото, з більшої відстані
          gsap.set(phoneMedia, { opacity: 0, x: 140, force3D: true });
          gsap.set(phone, { x: 0, force3D: true });
          gsap.set(text, { x: 0, force3D: true });
          gsap.set(photo, { x: 0, force3D: true });

          const enter = gsap.timeline({
            defaults: { ease: "power3.out" },
            onComplete: () => section.classList.add("is-ready"),
          });

          enter
            .to(tagline, { opacity: 1, y: 0, duration: 0.7 })
            .to(titleYou, { opacity: 1, y: 0, duration: 0.75 }, "-=0.45")
            .to(
              titleFill,
              { opacity: 1, y: 0, duration: 0.85, ease: "power2.out" },
              "-=0.55",
            )
            .to(titleSans, { opacity: 1, y: 0, duration: 0.75 }, "-=0.55")
            .to(desc, { opacity: 1, y: 0, duration: 0.7 }, "-=0.45")
            .to(cta, { opacity: 1, y: 0, duration: 0.65 }, "-=0.5")
            .to(
              photoMedia,
              {
                opacity: 1,
                x: 0,
                scale: 1,
                duration: 1.15,
                ease: "power3.out",
              },
              0.28,
            )
            .to(
              phoneMedia,
              { opacity: 1, x: 0, duration: 1.1, ease: "power3.out" },
              0.62,
            );

          const scrollOut = {
            trigger: section,
            start: "top top",
            end: "bottom top",
            scrub: 0.55,
            invalidateOnRefresh: true,
          };

          gsap.to(text, {
            x: () => Math.round(Math.min(window.innerWidth * 0.18, 220)),
            ease: "none",
            scrollTrigger: scrollOut,
          });

          gsap.to(photo, {
            x: () => Math.round(photo.offsetWidth * 1.2 + 96),
            ease: "none",
            scrollTrigger: { ...scrollOut },
          });

          gsap.to(phone, {
            x: () => Math.round(photo.offsetWidth * 1.45 + 160),
            ease: "none",
            scrollTrigger: { ...scrollOut },
          });

          const onLoad = () => ScrollTrigger.refresh();
          window.addEventListener("load", onLoad);
          return () => window.removeEventListener("load", onLoad);
        },
      );

      mm.add(
        "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        () => {
          const kicker = section.querySelector(".fata-m-kicker");
          const title = section.querySelector(".fata-m-title");
          const desc = section.querySelector(".fata-m-desc");
          const photo = section.querySelector(".fata-m-photo");
          const cta = section.querySelector(".fata-m-cta");
          if (!kicker || !title || !desc || !photo || !cta) return;

          const bits = [kicker, title, desc, photo, cta];
          gsap.set(bits, { opacity: 0, y: 28 });

          gsap
            .timeline({
              defaults: { ease: "power3.out" },
              onComplete: () => section.classList.add("is-ready"),
            })
            .to(kicker, { opacity: 1, y: 0, duration: 0.65 })
            .to(title, { opacity: 1, y: 0, duration: 0.8 }, "-=0.4")
            .to(desc, { opacity: 1, y: 0, duration: 0.65 }, "-=0.45")
            .to(photo, { opacity: 1, y: 0, duration: 0.85 }, "-=0.4")
            .to(cta, { opacity: 1, y: 0, duration: 0.6 }, "-=0.5");
        },
      );

      mm.add("(prefers-reduced-motion: reduce)", () => {
        section.classList.add("is-ready");
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="fata-hero">
      <div className="fata-hero-stage hidden min-[1024px]:block">
        <div className="fata-hero-board">
          <div className="fata-hero-main">
            <div ref={textRef} className="fata-hero-main-text">
              {/* Єдиний H1 сторінки — у мобільному блоці нижче (Google індексує мобільну версію) */}
              <p className="fata-tagline">
                Онлайн-планер на весілля <em>для всіх весільних завдань</em>
              </p>
              <p className="fata-title">
                <span className="fata-title-serif">
                  <span className="fata-title-you">Ваше</span>{" "}
                  <span className="fata-title-fill">ВЕСІЛЛЯ</span>
                </span>{" "}
                <span className="fata-title-sans">починається тут</span>
              </p>
              <p className="fata-desc">
                Плануйте бюджет, запрошуйте гостей, ведіть списки справ,
                контролюйте таймлайни — усе вдвох, в одному місці і без зайвого
                стресу.
              </p>
              <HeroCta className="fata-cta" />
            </div>
            <div ref={photoRef} className="fata-photo">
              <div ref={photoMediaRef} className="fata-photo-media">
                <Image
                  src="/landing/hero-photo.jpg"
                  alt="Руки застібають ґудзики на білій весільній сукні нареченої"
                  fill
                  priority
                  sizes="555px"
                />
              </div>
            </div>
            <div ref={phoneRef} className="fata-hero-phone">
              <div className="fata-hero-phone-media">
                <AppPhone animated />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fata-hero-mobile min-[1024px]:!hidden">
        <div className="fata-m-main">
          <h1 className="fata-m-kicker">
            Онлайн-планер на весілля <em>для всіх весільних завдань</em>
          </h1>
          <p className="fata-m-title">
            <span className="fata-m-top">
              <span className="fata-m-you">Ваше</span>{" "}
              <span className="fata-m-fill">ВЕСІЛЛЯ</span>
            </span>{" "}
            <span className="fata-m-sans">починається тут</span>
          </p>
          <p className="fata-m-desc">
            Плануйте бюджет, запрошуйте гостей, ведіть списки справ, контролюйте
            таймлайни — усе вдвох, в одному місці і без зайвого стресу.
          </p>
          <div className="fata-m-photo">
            <Image
              src="/landing/hero-photo.jpg"
              alt="Руки застібають ґудзики на білій весільній сукні нареченої"
              fill
              className="object-cover"
              sizes="(max-width: 1023px) 100vw, 555px"
              priority
            />
            <AppPhone className="fata-m-phone" />
          </div>
          <HeroCta className="fata-m-cta" />
        </div>
      </div>
    </section>
  );
}

export function HomeLanding() {
  useHomeSmoothScroll();

  return (
    <div className="fata-page">
      <HeroArtboard />

      <section className="fata-sec2">
        <div className="fata-sec2-photos">
          <RevealPhoto>
            <Image
              src="/landing/compare-1.jpg"
              alt="Наречений і наречена йдуть, тримаючись за руки, чорно-біле фото"
              fill
              sizes="42vw"
            />
          </RevealPhoto>

          <RevealPhoto>
            <Image
              src="/landing/compare-2.jpg"
              alt="Наречений надягає каблучку нареченій на палець, чорно-біле фото"
              fill
              sizes="42vw"
            />
          </RevealPhoto>

          <RevealPhoto>
            <Image src="/landing/compare-2.jpg" alt="" fill sizes="42vw" />
          </RevealPhoto>
        </div>
        <CompareQueue>
          <div className="fata-sec2-body">
            <div className="fata-sec2-body-wrap">
              <RevealCompareIntro>
                Ми змінюємо хаос і нерви на упорядковану спокійну організацію
                весілля:
              </RevealCompareIntro>
              <ComparePairs rows={DARK_ROWS} first={0} />
            </div>
          </div>
          <div className="fata-sec2-body is-light">
            <div className="fata-sec2-body-wrap">
              <ComparePairs
                rows={LIGHT_ROWS.slice(0, 2)}
                first={DARK_ROWS.length}
              />
              <RevealPhoto className="fata-sec2-breakphoto">
                <Image
                  src="/landing/compare-2.jpg"
                  alt=""
                  fill
                  sizes="100vw"
                />
              </RevealPhoto>
              <ComparePairs
                rows={LIGHT_ROWS.slice(2)}
                first={DARK_ROWS.length + 2}
                className="is-last"
              />
            </div>
          </div>
        </CompareQueue>
      </section>


      <MobileAppSection />

      <FeaturesStack />

      <Prefooter />
    </div>
  );
}
