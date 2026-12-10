// «Посадити»: зверху — гості з тих самих груп, що вже сидять за цим столом.
// Ланцюжок (пара, сім’я) не розриваємо: він потрапляє в підказки цілком, якщо хтось із нього підходить.
import type { SeatingGuestsDraft } from "@/lib/seating-draft";
import type { PlanFlatGuest, PlanTable } from "@/lib/seating-plan";

export function splitSuggested(
  guests: PlanFlatGuest[],
  table: PlanTable | undefined,
  assignments: SeatingGuestsDraft["assignments"],
  clusterRootOf: (guest: PlanFlatGuest) => string | null,
): { suggested: PlanFlatGuest[]; others: PlanFlatGuest[] } {
  const groupsHere = new Set<string>();
  for (const seat of table?.seats ?? []) {
    const assign = seat.guestKey ? (assignments[seat.guestKey] ?? null) : null;
    if (assign) groupsHere.add(String(assign));
  }
  if (groupsHere.size === 0) return { suggested: [], others: guests };

  const unitOf = (g: PlanFlatGuest) => clusterRootOf(g) ?? g.key;
  const fits = new Set<string>();
  for (const g of guests) {
    const assign = assignments[g.key] ?? null;
    if (assign && groupsHere.has(String(assign))) fits.add(unitOf(g));
  }
  return {
    suggested: guests.filter((g) => fits.has(unitOf(g))),
    others: guests.filter((g) => !fits.has(unitOf(g))),
  };
}
