import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** How far back toward the title a photo starts (1 = right under it). */
const START_PULL = 0.9;

/**
 * Photos fly out from under the title to their collage spots once,
 * when the middle of the block scrolls into view. No pin, no loop.
 */
export function setupPrefooterBurst(opts: {
  section: HTMLElement;
  stage: HTMLElement;
}): () => void {
  const { section, stage } = opts;

  const ctx = gsap.context(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const images = Array.from(
        stage.querySelectorAll<HTMLElement>(".prefooter__image"),
      ).filter((el) => el.offsetParent !== null);
      if (!images.length) return;

      // Offsets in stage units: the stage's scale() applies to them as well.
      const centerX = stage.offsetWidth / 2;
      const centerY = stage.offsetHeight / 2;
      const towardCenter = (el: HTMLElement) => ({
        x: (centerX - (el.offsetLeft + el.offsetWidth / 2)) * START_PULL,
        y: (centerY - (el.offsetTop + el.offsetHeight / 2)) * START_PULL,
      });

      gsap.set(images, {
        x: (_i: number, el: HTMLElement) => towardCenter(el).x,
        y: (_i: number, el: HTMLElement) => towardCenter(el).y,
        scale: 0.35,
        rotation: () => gsap.utils.random(-8, 8),
        opacity: 0,
        force3D: true,
      });

      gsap.to(images, {
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
        opacity: 1,
        duration: 1.4,
        ease: "power3.out",
        stagger: { each: 0.035, from: "center" },
        scrollTrigger: {
          trigger: section,
          start: "center bottom",
          once: true,
        },
      });
    });
  }, section);

  return () => ctx.revert();
}
