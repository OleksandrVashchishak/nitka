import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LANDING_PIN_IDS } from "@/components/landing/landing-pin-ids";

gsap.registerPlugin(ScrollTrigger);

/** Below this the artboard is wider than the screen and the block is 100lvh. */
const COMPACT_MQ = "(max-width: 1023px)";
/** Artboard width the collage is laid out in (stage units). */
const STAGE_WIDTH = 1440;
/** Clear space kept between a photo and the title/button. */
const TEXT_GAP = 28;

type Box = { left: number; top: number; right: number; bottom: number };

/** Per-photo character, so the flock moves loosely rather than as one ring. */
type Flight = {
  /** Share of its distance from the middle line kept at the screen edges. */
  edgeSpread: number;
  /** Extra spread at the centre, on top of what clears the text. */
  arcExtra: number;
  /** Extra distance before entering / after leaving: different speeds. */
  leadIn: number;
  leadOut: number;
  /** Outward bobbing: size (stage units), waves across the screen, phase. */
  bob: number;
  bobWaves: number;
  bobPhase: number;
  /** Resting tilt and how much it leans along the arc, degrees. */
  baseTilt: number;
  arcTilt: number;
};

/** Small deterministic PRNG: the same "chaos" on every load. */
const seeded = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const between = (random: () => number, min: number, max: number) =>
  min + (max - min) * random();

const flightFor = (index: number): Flight => {
  const random = seeded(index * 7919 + 17);
  return {
    edgeSpread: between(random, 0.25, 0.7),
    arcExtra: between(random, 1, 1.3),
    leadIn: between(random, 0, 320),
    leadOut: between(random, 0, 320),
    bob: between(random, 6, 22),
    bobWaves: between(random, 1.2, 2.6),
    bobPhase: between(random, 0, Math.PI * 2),
    baseTilt: between(random, -5, 5),
    arcTilt: between(random, 2, 7),
  };
};


/**
 * The collage flies once from off-screen right to off-screen left: it starts
 * as the block enters the viewport and finishes when the pin releases.
 * Photos trace a loose oval around the title — drawn toward the middle line
 * at the screen edges, spreading up or down past the text at the centre —
 * each at its own speed, arc depth, bobbing and tilt, so it reads as a
 * scattered flock rather than a ring. The text is always cleared.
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
    const flights = cards.map((_card, i) => flightFor(i));
    let bounds = { left: 0, right: STAGE_WIDTH };
    // Screen width in stage units: the whole artboard on desktop, a part of it on phones.
    let viewWidth = STAGE_WIDTH;
    const isCompact = () => window.matchMedia(COMPACT_MQ).matches;
    // Per card: its distance from the middle line and how far it spreads at the centre.
    let spreads: { offset: number; centre: number }[] = [];

    const measure = () => {
      const stageRect = stage.getBoundingClientRect();
      const scale = stageRect.width / STAGE_WIDTH || 1;
      viewWidth = section.clientWidth / scale;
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
      const textEdge = Math.min(0.9, (text.right - text.left) / viewWidth);
      const atTextEdge = 1 - textEdge * textEdge;
      spreads = cards.map((card) => {
        const half = card.offsetHeight / 2;
        const offset = card.offsetTop + half - middle || 1;
        const distance = Math.abs(offset);
        // Spread at the text edge must clear the text.
        const needAtEdge = (textHalf + half) / distance;
        const { edgeSpread, arcExtra } = flights[cards.indexOf(card)];
        const centre = edgeSpread + (needAtEdge - edgeSpread) / atTextEdge;
        // Stay inside the block.
        const room =
          offset < 0
            ? (middle - half) / distance
            : (stage.offsetHeight - middle - half) / distance;
        return {
          offset,
          centre: Math.min(Math.max(centre, 1) * arcExtra, Math.max(room, needAtEdge)),
        };
      });
      bounds = {
        left: Math.min(...cards.map((card) => card.offsetLeft)),
        right: Math.max(...cards.map((card) => card.offsetLeft + card.offsetWidth)),
      };
    };

    const xSetters = cards.map((card) => gsap.quickSetter(card, "x", "px"));
    const ySetters = cards.map((card) => gsap.quickSetter(card, "y", "px"));
    const rotSetters = cards.map((card) =>
      gsap.quickSetter(card, "rotation", "deg"),
    );
    // 0 = every photo just past the right edge, 1 = just past the left one.
    const state = { progress: 0 };

    const render = () => {
      const half = viewWidth / 2;
      cards.forEach((card, i) => {
        const flight = flights[i];
        const left = card.offsetLeft;
        // The collage keeps its layout; each photo just runs a little longer
        // or shorter, so they overtake each other on the way.
        const startX = viewWidth - bounds.left + 8 + flight.leadIn;
        const endX = -bounds.right - 8 - flight.leadOut;
        const x = startX + (endX - startX) * state.progress;
        xSetters[i](x);

        const centerX = left + card.offsetWidth / 2 + x;
        const t = Math.max(-1, Math.min(1, (centerX - half) / half));
        const { offset, centre } = spreads[i];
        const spread =
          flight.edgeSpread + (centre - flight.edgeSpread) * (1 - t * t);
        // Bobbing only ever pushes away from the text, never into it.
        const bob =
          flight.bob *
          (0.5 + 0.5 * Math.sin(t * Math.PI * flight.bobWaves + flight.bobPhase));
        ySetters[i](offset * (spread - 1) + Math.sign(offset) * bob);
        rotSetters[i](flight.baseTilt - t * flight.arcTilt * Math.sign(offset));
      });
    };

    measure();
    render();

    // The pin holds the block in place; the flight itself starts earlier, as
    // soon as the block enters from below, and ends together with the pin.
    const pin = ScrollTrigger.create({
      id: LANDING_PIN_IDS[1],
      trigger: section,
      // 100lvh from the very top: no strip below when mobile browser bars collapse.
      start: () => (isCompact() ? "top top" : "center center"),
      end: () =>
        `+=${Math.round(window.innerHeight * (isCompact() ? 1.8 : 2.2))}`,
      pin: true,
      invalidateOnRefresh: true,
      onRefresh: () => {
        measure();
        render();
      },
    });

    gsap.fromTo(
      state,
      { progress: 0 },
      {
        progress: 1,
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

    // The photos are gone by the time the footer scrolls in, and the block is
    // taller than what is left on screen: the text would end up under the
    // header above an empty band. Ease it down so that, at the very end of the
    // page, it sits in the middle of the part of the block still visible.
    const endShift = () => {
      // The phone footer is taller than the screen: the block just scrolls away.
      if (isCompact()) return 0;
      const vh = window.innerHeight;
      const height = section.offsetHeight;
      const header =
        document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      const top = (vh - height) / 2 - (ScrollTrigger.maxScroll(window) - pin.end);
      const visibleTop = Math.max(top, Math.max(0, header));
      const visibleBottom = Math.min(top + height, vh);
      return Math.max(0, (visibleTop + visibleBottom) / 2 - (top + height / 2));
    };

    // Keep the CSS centring (translate -50% -50%) as percents GSAP owns.
    gsap.set(content, { xPercent: -50, yPercent: -50, x: 0, y: 0 });
    gsap.fromTo(
      content,
      { y: 0 },
      {
        y: endShift,
        ease: "none",
        immediateRender: false,
        scrollTrigger: {
          trigger: section,
          start: () => pin.end,
          end: "max",
          scrub: true,
          invalidateOnRefresh: true,
        },
      },
    );
  }, section);

  return () => ctx.revert();
}
