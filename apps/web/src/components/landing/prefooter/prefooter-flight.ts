import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LANDING_PIN_IDS } from "@/components/landing/landing-pin-ids";

gsap.registerPlugin(ScrollTrigger);

/** Artboard width the collage is laid out in (stage units). */
const STAGE_WIDTH = 1440;
/** Clear space kept between a photo and the title/button. */
const TEXT_GAP = 28;
/** Horizontal distance over which a photo eases off its detour. */
const DETOUR_FADE = 260;

type Box = { left: number; top: number; right: number; bottom: number };

const smoothstep = (edge: number, value: number) => {
  const t = Math.min(1, Math.max(0, value / edge));
  return t * t * (3 - 2 * t);
};

/**
 * The collage flies once from off-screen right to off-screen left: it starts
 * as the block enters the viewport and finishes when the pin releases. Near
 * the title each photo bends up (if it sits above the middle) or down, just
 * enough to pass the text, then returns to its line.
 */
export function setupPrefooterFlight(opts: {
  section: HTMLElement;
  stage: HTMLElement;
  collage: HTMLElement;
  content: HTMLElement;
}): () => void {
  const { section, stage, collage, content } = opts;

  const ctx = gsap.context(() => {
    const cards = Array.from(
      collage.querySelectorAll<HTMLElement>(".prefooter__image"),
    );
    if (!cards.length) return;

    let text: Box = { left: 0, top: 0, right: 0, bottom: 0 };
    let bounds = { left: 0, right: STAGE_WIDTH };
    // Per card: how far it must move (stage units) to clear the text, and which way.
    let detours: number[] = [];

    const measure = () => {
      const stageRect = stage.getBoundingClientRect();
      const scale = stageRect.width / STAGE_WIDTH || 1;
      const rect = content.getBoundingClientRect();
      text = {
        left: (rect.left - stageRect.left) / scale - TEXT_GAP,
        right: (rect.right - stageRect.left) / scale + TEXT_GAP,
        top: (rect.top - stageRect.top) / scale - TEXT_GAP,
        bottom: (rect.bottom - stageRect.top) / scale + TEXT_GAP,
      };
      const middle = (text.top + text.bottom) / 2;
      detours = cards.map((card) => {
        const top = card.offsetTop;
        const bottom = top + card.offsetHeight;
        if (top + card.offsetHeight / 2 < middle) {
          return -Math.max(0, bottom - text.top);
        }
        return Math.max(0, text.bottom - top);
      });
      bounds = {
        left: Math.min(...cards.map((card) => card.offsetLeft)),
        right: Math.max(...cards.map((card) => card.offsetLeft + card.offsetWidth)),
      };
    };

    const ySetters = cards.map((card) => gsap.quickSetter(card, "y", "px"));
    const state = { x: 0 };

    const render = () => {
      gsap.set(collage, { x: state.x });
      cards.forEach((card, i) => {
        const left = card.offsetLeft + state.x;
        const right = left + card.offsetWidth;
        const apart = Math.max(0, text.left - right, left - text.right);
        ySetters[i](detours[i] * (1 - smoothstep(DETOUR_FADE, apart)));
      });
    };

    // Collage starts just past the right edge and ends just past the left one.
    const startX = () => STAGE_WIDTH - bounds.left + 8;
    const endX = () => -bounds.right - 8;

    measure();
    state.x = startX();
    render();

    // The pin holds the block in place; the flight itself starts earlier, as
    // soon as the block enters from below, and ends together with the pin.
    const pin = ScrollTrigger.create({
      id: LANDING_PIN_IDS[1],
      trigger: section,
      start: "center center",
      end: () => `+=${Math.round(window.innerHeight * 2.2)}`,
      pin: true,
      invalidateOnRefresh: true,
      onRefresh: () => {
        measure();
        render();
      },
    });

    gsap.fromTo(
      state,
      { x: () => startX() },
      {
        x: () => endX(),
        ease: "none",
        onUpdate: render,
        scrollTrigger: {
          trigger: section,
          start: "top 85%",
          end: () => pin.end,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      },
    );
  }, section);

  return () => ctx.revert();
}
