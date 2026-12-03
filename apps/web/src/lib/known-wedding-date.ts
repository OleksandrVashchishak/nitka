import type { Wedding } from "@/lib/dashboard-api";

/**
 * Справжня дата весілля або null, якщо її ще не обрали: API завжди тримає дату
 * (тимчасова, на рік уперед), а правду каже прапорець dateUndecided.
 */
export function knownWeddingDate(
  wedding: Pick<Wedding, "date" | "dateUndecided">,
) {
  return wedding.dateUndecided ? null : wedding.date || null;
}
