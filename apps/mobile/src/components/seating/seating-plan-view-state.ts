// Чиста логіка табів плану (seating-plan.tsx вебу): чипи активних фільтрів, підписи сторін.
import type { SeatingGuestGroup } from "@/lib/seating-draft";
import type { PlanFilters, PlanTable } from "@/lib/seating-plan";
import { uaGuestsOfLabel } from "@/lib/ua-name-case";

export type PlanTab = "map" | "guests" | "tables";

export const PLAN_TABS: readonly { id: PlanTab; label: string }[] = [
  { id: "map", label: "Карта розсадки" },
  { id: "guests", label: "Список гостей" },
  { id: "tables", label: "Столи" },
];

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

/** «Гості Олі» / «Гості нареченої» — фільтр сторони. */
export function sideLabels(partnerOneName: string, partnerTwoName: string) {
  return {
    bride: uaGuestsOfLabel(firstName(partnerOneName), "нареченої"),
    groom: uaGuestsOfLabel(firstName(partnerTwoName), "нареченого"),
  };
}

export type FilterChip = {
  /** Який фільтр скидає тап по чипу. */
  filter: keyof PlanFilters;
  label: string;
  /** Чип групи — з кольоровою крапкою і темною рамкою. */
  groupId?: string;
};

/** Чипи під пошуком (activeFilterChips вебу): тап по чипу скидає свій фільтр. */
export function activeFilterChips(
  filters: PlanFilters,
  namedGroups: SeatingGuestGroup[],
  tables: PlanTable[],
  sides: { bride: string; groom: string },
): FilterChip[] {
  const chips: FilterChip[] = [];
  if (filters.seat === "seated") chips.push({ filter: "seat", label: "Посаджені" });
  else if (filters.seat === "unseated") chips.push({ filter: "seat", label: "Не посаджені" });
  if (filters.group !== "all") {
    const group = namedGroups.find((g) => g.id === filters.group);
    const label =
      filters.group === "presidium" ? "Президіум" : filters.group === "kids" ? "Дитячий стіл" : group?.name || "Група";
    chips.push({ filter: "group", label, groupId: group?.id });
  }
  if (filters.side === "BRIDE") chips.push({ filter: "side", label: sides.bride });
  else if (filters.side === "GROOM") chips.push({ filter: "side", label: sides.groom });
  else if (filters.side === "BOTH") chips.push({ filter: "side", label: "Спільні" });
  if (filters.table !== "all") {
    chips.push({ filter: "table", label: tables.find((t) => t.id === filters.table)?.label || "Стіл" });
  }
  return chips;
}
