// Підписи огляду після весілля: рядок «дата · місто» під фото й підписи до цифр підсумків.
const MONTHS = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

function plural(n: number, one: string, few: string, many: string) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

/** «12 жовтня 2026 · Львів»; місто пропускаємо, якщо його не обрали. */
export function postWeddingMeta(wedding: { date: string; city: string; cityUndecided?: boolean }) {
  const [year, month, day] = wedding.date.slice(0, 10).split("-").map(Number);
  const monthName = month ? MONTHS[month - 1] : undefined;
  const date = year && monthName && day ? `${day} ${monthName} ${year}` : "";
  const city = wedding.cityUndecided ? "" : wedding.city.trim();
  return [date, city].filter(Boolean).join(" · ");
}

export function guestsCaption(n: number) {
  return plural(n, "гість", "гості", "гостей");
}

export function vendorsCaption(n: number) {
  return plural(n, "підрядник", "підрядники", "підрядників");
}
