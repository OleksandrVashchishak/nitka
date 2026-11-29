import "@testing-library/jest-dom/vitest";

// jsdom не має matchMedia, а UI-кіт (напр. хвиля в Button) перевіряє prefers-reduced-motion.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
