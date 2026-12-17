import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LANDING_PIN_IDS } from "@/components/landing/landing-pin-ids";

gsap.registerPlugin(ScrollTrigger);

/** Artboard width the collage is laid out in (stage units). */
const STAGE_WIDTH = 1440;
/** Clear space kept between a photo and the title/button. */
const TEXT_GAP = 28;
/** At the screen edges a photo sits this share of its distance from the middle line. */
const EDGE_SPREAD = 0.45;
/** Extra spread at the very middle, on top of what clears the text. */
const ARC_EXTRA = 1.08;
/** Tilt at the screen edges, degrees — photos lean along the arc. */
const ARC_TILT = 5;

type Box = { left: number; top: number; right: number; bottom: number };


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
    // Per card: its distance from the middle line and how far it spreads at the centre.
    let spreads: { offset: number; centre: number }[] = [];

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
      const textHalf = (text.bottom - text.top) / 2;
      // Where the text edge falls on the arc (0 = middle, 1 = screen edge).
      const textEdge = Math.min(0.9, (text.right - text.left) / STAGE_WIDTH);
      const atTextEdge = 1 - textEdge * textEdge;
      spreads = cards.map((card) => {
        const half = card.offsetHeight / 2;
        const offset = card.offsetTop + half - middle || 1;
        const distance = Math.abs(offset);
        // Spread at the text edge must clear the text.
        const needAtEdge = (textHalf + half) / distance;
        const centre =
          EDGE_SPREAD + (needAtEdge - EDGE_SPREAD) / atTextEdge;
        // Stay inside the block.
        const room =
          offset < 0
            ? (middle - half) / distance
            : (stage.offsetHeight - middle - half) / distance;
        return {
          offset,
          centre: Math.min(Math.max(centre, 1) * ARC_EXTRA, Math.max(room, needAtEdge)),
        };
      });
      bounds = {
        left: Math.min(...cards.map((card) => card.offsetLeft)),
        right: Math.max(...cards.map((card) => card.offsetLeft + card.offsetWidth)),
      };
    };

    const ySetters = cards.map((card) => gsap.quickSetter(card, "y", "px"));
    const rotSetters = cards.map((card) =>
      gsap.quickSetter(card, "rotation", "deg"),
    );
    const state = { x: 0 };

    const render = () => {
      gsap.set(collage, { x: state.x });
      const half = STAGE_WIDTH / 2;
      cards.forEach((card, i) => {
        const centerX = card.offsetLeft + card.offsetWidth / 2 + state.x;
        const t = Math.max(-1, Math.min(1, (centerX - half) / half));
        const { offset, centre } = spreads[i];
        const spread = EDGE_SPREAD + (centre - EDGE_SPREAD) * (1 - t * t);
        ySetters[i](offset * (spread - 1));
        // Lean along the oval: tangent of the arc at this point.
        rotSetters[i](-t * ARC_TILT * Math.sign(offset));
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
