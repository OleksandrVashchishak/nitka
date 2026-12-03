// Тільки веб: завантаження й збереження дошок на сервері та разове перенесення
// дошок, які раніше жили в localStorage цього браузера.
import {
  getInspirationBoards,
  putInspirationBoards,
} from "@/lib/inspiration-api";
import {
  defaultInspirationBoards,
  type InspirationBoard,
} from "@/lib/inspiration-boards";

function legacyKey(weddingId: string) {
  return `fata-inspiration-boards:v4:${weddingId}`;
}

function readLegacyBoards(weddingId: string): InspirationBoard[] | null {
  try {
    const raw = localStorage.getItem(legacyKey(weddingId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as InspirationBoard[];
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter(
        (b) =>
          b &&
          typeof b.id === "string" &&
          typeof b.title === "string" &&
          Array.isArray(b.images),
      )
      .map((b) => ({
        id: b.id,
        title: b.title,
        images: b.images.filter((src): src is string => typeof src === "string"),
      }));
  } catch {
    return null;
  }
}

// Збереження йдуть по черзі, а читання чекає на них: перехід між сторінками
// дошок не має показати стан, старіший за щойно збережений.
let queue: Promise<unknown> = Promise.resolve();

export function saveBoards(boards: InspirationBoard[]) {
  const next = queue.then(() => putInspirationBoards(boards));
  queue = next.catch(() => undefined);
  return next;
}

export async function loadBoards(
  weddingId: string,
): Promise<InspirationBoard[]> {
  await queue;
  const { boards } = await getInspirationBoards();
  if (boards) return boards;

  const legacy = readLegacyBoards(weddingId);
  if (!legacy) return defaultInspirationBoards();
  // Не вдалось перенести — спробуємо наступного разу, ключ не видаляємо.
  await saveBoards(legacy).catch(() => undefined);
  return legacy;
}
