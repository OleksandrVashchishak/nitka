export type InspirationBoard = {
  id: string;
  title: string;
  images: string[];
};

/** Стартові дошки: фото в public/inspiration, щоб порожня дошка не була мертвою. */
export const DEFAULT_INSPIRATION_BOARDS: InspirationBoard[] = [
  {
    id: "photoshoot",
    title: "Фотосесія",
    images: [
      "/inspiration/photoshoot-1.jpg",
      "/inspiration/photoshoot-2.jpg",
      "/inspiration/photoshoot-3.jpg",
      "/inspiration/photoshoot-4.jpg",
      "/inspiration/photoshoot-5.jpg",
      "/inspiration/photoshoot-6.jpg",
      "/inspiration/photoshoot-7.jpg",
      "/inspiration/photoshoot-8.jpg",
    ],
  },
  {
    id: "tables",
    title: "Столи",
    images: [
      "/inspiration/tables-1.jpg",
      "/inspiration/tables-2.jpg",
      "/inspiration/tables-3.jpg",
      "/inspiration/tables-4.jpg",
    ],
  },
  {
    id: "florals",
    title: "Флористика",
    images: [
      "/inspiration/florals-1.jpg",
      "/inspiration/florals-2.jpg",
      "/inspiration/florals-3.jpg",
      "/inspiration/florals-4.jpg",
      "/inspiration/florals-5.jpg",
    ],
  },
  {
    id: "arch",
    title: "Арка",
    images: [
      "/inspiration/arch-1.jpg",
      "/inspiration/arch-2.jpg",
    ],
  },
  {
    id: "cake",
    title: "Торт",
    images: [
      "/inspiration/cake-1.jpg",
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
