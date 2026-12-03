export type InspirationBoard = {
  id: string;
  title: string;
  images: string[];
};

/** Lightweight starter photos so empty boards don't feel dead. */
export const DEFAULT_INSPIRATION_BOARDS: InspirationBoard[] = [
  {
    id: "bouquets",
    title: "Букети",
    images: [
      "/landing/prefooter/footer-placeholder-2.jpg",
      "/landing/prefooter/footer-placeholder-7.jpg",
      "/landing/prefooter/footer-placeholder-14.jpg",
      "/landing/couple.jpg",
    ],
  },
  {
    id: "tables",
    title: "Столи",
    images: [
      "/landing/prefooter/footer-placeholder-4.jpg",
      "/landing/feat-3.jpg",
      "/landing/prefooter/footer-placeholder-10.jpg",
      "/landing/feat-4.jpg",
    ],
  },
  {
    id: "arch",
    title: "Арка",
    images: [
      "/wedding-site/story.jpg",
      "/landing/prefooter/footer-placeholder-3.jpg",
      "/landing/prefooter/footer-placeholder-18.jpg",
      "/wedding-site/hero.jpg",
    ],
  },
  {
    id: "other",
    title: "Інше",
    images: [
      "/landing/hero-photo.jpg",
      "/landing/prefooter/footer-placeholder-11.jpg",
      "/landing/prefooter/footer-placeholder-1.jpg",
      "/landing/prefooter/footer-placeholder-6.jpg",
    ],
  },
];

export function imageCountLabel(count: number) {
  const n = Math.max(0, Math.round(count));
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 14) return `${n} зображень`;
  if (mod10 === 1) return `${n} зображення`;
  if (mod10 >= 2 && mod10 <= 4) return `${n} зображення`;
  return `${n} зображень`;
}

/** Копія стартових дощок — для пари, яка ще нічого не зберігала. */
export function defaultInspirationBoards(): InspirationBoard[] {
  return DEFAULT_INSPIRATION_BOARDS.map((b) => ({
    ...b,
    images: [...b.images],
  }));
}

const DEFAULT_INSPIRATION_IMAGE_SET = new Set(
  DEFAULT_INSPIRATION_BOARDS.flatMap((b) => b.images),
);

/** Фото для Огляду: власні, а поки їх немає — стартові. */
export function inspirationShowcase(boards: InspirationBoard[]): string[] {
  const own = boards.flatMap((b) =>
    b.images.filter((src) => !DEFAULT_INSPIRATION_IMAGE_SET.has(src)),
  );
  return own.length
    ? own
    : DEFAULT_INSPIRATION_BOARDS.flatMap((b) => b.images);
}

export function newInspirationBoardId() {
  return `board-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/** Tile aspect ratios from the board-card collage (same grid language). */
export const INSPIRATION_TILE_ASPECTS = [
  119 / 117,
  119 / 153,
  119 / 124,
  119 / 88,
] as const;

export function inspirationTileAspect(index: number) {
  return INSPIRATION_TILE_ASPECTS[index % INSPIRATION_TILE_ASPECTS.length];
}
