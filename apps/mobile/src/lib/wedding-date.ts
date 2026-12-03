// Дата весілля, коли її ще не обрали: API завжди тримає дату (тимчасова, на рік уперед),
// а правду каже прапорець dateUndecided.
import type { upsertWedding, Wedding } from "@/lib/dashboard-api";

/** Справжня дата весілля або null, якщо її ще не обрали. */
export function knownWeddingDate(wedding: Pick<Wedding, "date" | "dateUndecided">) {
  return wedding.dateUndecided ? null : wedding.date || null;
}

/** Тіло upsertWedding для нової дати — як persistWeddingPatch у couple-settings-page.tsx. */
export function weddingDatePayload(wedding: Wedding, date: string): Parameters<typeof upsertWedding>[0] {
  return {
    date,
    dateUndecided: false,
    city: wedding.city,
    guests: wedding.guests,
    budget: wedding.budget,
    partnerOneName: wedding.partnerOneName,
    partnerTwoName: wedding.partnerTwoName,
    couplePhotoUrl: wedding.couplePhotoUrl,
    planningStage: wedding.planningStage,
    cityUndecided: wedding.cityUndecided,
    guestsUndecided: wedding.guestsUndecided,
  };
}
