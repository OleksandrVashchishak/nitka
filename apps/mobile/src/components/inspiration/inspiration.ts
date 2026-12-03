// Чиста логіка дошок натхнення (couple-inspiration-page.tsx): перетворення списку дошок
// і розкладка фото у дві колонки, як CSS `column-count: 2`.
import type { InspirationBoard } from "@/lib/inspiration-boards";

export type BoardsChange = (boards: InspirationBoard[]) => InspirationBoard[];

export const addBoard =
  (id: string, title: string): BoardsChange =>
  (boards) => [...boards, { id, title, images: [] }];

export const renameBoard =
  (id: string, title: string): BoardsChange =>
  (boards) =>
    boards.map((board) => (board.id === id ? { ...board, title } : board));

export const removeBoard =
  (id: string): BoardsChange =>
  (boards) =>
    boards.filter((board) => board.id !== id);

export const addImages =
  (id: string, urls: string[]): BoardsChange =>
  (boards) =>
    boards.map((board) => (board.id === id ? { ...board, images: [...board.images, ...urls] } : board));

/** Прибрати фото за місцем; `url` захищає від чужої зміни списку тим часом. */
export const removeImage =
  (id: string, index: number, url: string): BoardsChange =>
  (boards) =>
    boards.map((board) => {
      if (board.id !== id) return board;
      const at = board.images[index] === url ? index : board.images.indexOf(url);
      return at < 0 ? board : { ...board, images: board.images.filter((_, i) => i !== at) };
    });

export function addedImagesText(count: number) {
  return count === 1 ? "Зображення на дошці" : `${count} зображень на дошці`;
}

/**
 * Дві колонки по порядку: перші фото — ліва, решта — права, висоти якомога рівніші.
 * `aspects` — ширина / висота кожного фото; повертає індекси.
 */
export function splitColumns(aspects: number[]): [number[], number[]] {
  const heights = aspects.map((aspect) => 1 / aspect);
  const total = heights.reduce((sum, h) => sum + h, 0);
  let left = 0;
  let cut = 0;
  let best = Infinity;
  for (let i = 0; i < heights.length; i++) {
    left += heights[i];
    const taller = Math.max(left, total - left);
    if (taller <= best) {
      best = taller;
      cut = i + 1;
    }
  }
  const all = aspects.map((_, i) => i);
  return [all.slice(0, cut), all.slice(cut)];
}
