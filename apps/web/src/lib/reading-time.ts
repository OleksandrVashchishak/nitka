/** Швидкість читання українського тексту, слів за хвилину. */
const WORDS_PER_MINUTE = 180;

/** Кількість слів у тексті (HTML-теги відкидаються). */
export function countWords(...parts: Array<string | null | undefined>) {
  return parts
    .filter(Boolean)
    .join(" ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

export function readingMinutes(words: number) {
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** «1 хвилина», «3 хвилини», «12 хвилин» читання. */
export function readingTimeLabel(minutes: number) {
  const mod10 = minutes % 10;
  const mod100 = minutes % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? "хвилина"
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? "хвилини"
        : "хвилин";
  return `${minutes} ${word} читання`;
}
