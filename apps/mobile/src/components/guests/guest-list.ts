// Фільтри, сортування й лічильники списку гостей — як у guests-page.tsx вебу
// (там ця логіка всередині компонента, тому тут переписана). Чисті функції.
import { isInvitedGuest } from "@/components/guests/guest-invited";
import { partyHasChild } from "@/lib/guest-party";
import type { Guest, RsvpStatus } from "@/lib/guests-api";
import { matchesSearch } from "@/lib/list-search";

export type SideFilter = "all" | "BRIDE" | "GROOM";
export type InviteFilter = "all" | "not_invited" | "invited";
export type RsvpFilter = "all" | RsvpStatus;
export type AgeFilter = "all" | "adult" | "child";
export type SortMode = "recent" | "alpha" | "rsvp";

export type GuestFilters = {
  side: SideFilter;
  invite: InviteFilter;
  rsvp: RsvpFilter;
  age: AgeFilter;
};

export const EMPTY_FILTERS: GuestFilters = { side: "all", invite: "all", rsvp: "all", age: "all" };

export const SORT_OPTIONS = [
  { value: "recent", label: "Недавно додані" },
  { value: "alpha", label: "За алфавітом" },
  { value: "rsvp", label: "За відповіддю" },
] as const satisfies readonly { value: SortMode; label: string }[];

export const RSVP_UI: Record<RsvpStatus, { label: string; tone: "yes" | "no" | "maybe" | "pending" }> = {
  YES: { label: "Прийде", tone: "yes" },
  NO: { label: "Відмова", tone: "no" },
  MAYBE: { label: "Можливо прийде", tone: "maybe" },
  PENDING: { label: "Ще не відповіли", tone: "pending" },
};

const RSVP_ORDER: Record<RsvpStatus, number> = { YES: 0, MAYBE: 1, PENDING: 2, NO: 3 };

export function sortGuests(list: Guest[], mode: SortMode): Guest[] {
  return [...list].sort((a, b) => {
    if (mode === "alpha") return a.name.localeCompare(b.name, "uk");
    if (mode === "rsvp") {
      const diff = RSVP_ORDER[a.rsvpStatus] - RSVP_ORDER[b.rsvpStatus];
      if (diff !== 0) return diff;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function matchesFilters(guest: Guest, filters: GuestFilters) {
  if (filters.side !== "all" && guest.side !== filters.side) return false;
  if (filters.invite === "invited" && !isInvitedGuest(guest)) return false;
  if (filters.invite === "not_invited" && isInvitedGuest(guest)) return false;
  if (filters.rsvp !== "all" && guest.rsvpStatus !== filters.rsvp) return false;
  if (filters.age === "child" && !partyHasChild(guest)) return false;
  if (filters.age === "adult" && partyHasChild(guest)) return false;
  return true;
}

/** Список з фільтрами й сортуванням (мобільний адаптив: пошук окремо, без фільтрів). */
export function filterGuests(guests: Guest[], filters: GuestFilters, mode: SortMode) {
  return sortGuests(
    guests.filter((guest) => matchesFilters(guest, filters)),
    mode,
  );
}

/** Пошук на мобілці — по всьому списку, без фільтрів (як у вебі). `term` уже нормалізований. */
export function searchGuests(guests: Guest[], term: string, mode: SortMode) {
  if (!term) return [];
  return sortGuests(
    guests.filter((guest) => matchesSearch(guest.name, term)),
    mode,
  );
}

export function activeFilterCount(filters: GuestFilters) {
  return [filters.side, filters.invite, filters.rsvp, filters.age].filter((value) => value !== "all").length;
}

export function countGuests(guests: Guest[]) {
  const count = (fn: (guest: Guest) => boolean) => guests.filter(fn).length;
  return {
    side: { all: guests.length, BRIDE: count((g) => g.side === "BRIDE"), GROOM: count((g) => g.side === "GROOM") },
    invite: {
      all: guests.length,
      not_invited: count((g) => !isInvitedGuest(g)),
      invited: count((g) => isInvitedGuest(g)),
    },
    rsvp: {
      all: guests.length,
      YES: count((g) => g.rsvpStatus === "YES"),
      NO: count((g) => g.rsvpStatus === "NO"),
      MAYBE: count((g) => g.rsvpStatus === "MAYBE"),
      PENDING: count((g) => g.rsvpStatus === "PENDING"),
    },
    age: {
      all: guests.length,
      adult: count((g) => !partyHasChild(g)),
      child: count((g) => partyHasChild(g)),
    },
  };
}
