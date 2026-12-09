import type { Guest } from "@/lib/guests-api";
import { normalizeSearchText } from "@/lib/list-search";

import {
  activeFilterCount,
  countGuests,
  EMPTY_FILTERS,
  filterGuests,
  searchGuests,
  sortGuests,
} from "./guest-list";

function guest(patch: Partial<Guest> & Pick<Guest, "id" | "name">): Guest {
  return {
    email: null,
    phone: null,
    side: "BOTH",
    rsvpStatus: "PENDING",
    plusOne: false,
    plusOneName: null,
    plusOneAttending: null,
    allergies: null,
    notes: null,
    inviteToken: "t",
    respondedAt: null,
    createdAt: "2026-11-01T10:00:00.000Z",
    ...patch,
  };
}

const guests = [
  guest({ id: "1", name: "Олена Коваль", side: "BRIDE", createdAt: "2026-11-01T10:00:00.000Z" }),
  guest({ id: "2", name: "Андрій Мельник", side: "GROOM", rsvpStatus: "YES", phone: "+380671234567", respondedAt: "2026-11-05T10:00:00.000Z", createdAt: "2026-11-03T10:00:00.000Z" }),
  guest({ id: "3", name: "Тест Дитина", side: "BRIDE", notes: "[child]", rsvpStatus: "NO", createdAt: "2026-11-02T10:00:00.000Z" }),
  guest({ id: "4", name: "Ірина Дʼяченко", side: "BOTH", rsvpStatus: "MAYBE", notes: "[invited]", createdAt: "2026-11-04T10:00:00.000Z" }),
];

test("сортування: недавно додані, за алфавітом, за відповіддю", () => {
  expect(sortGuests(guests, "recent").map((g) => g.id)).toEqual(["4", "2", "3", "1"]);
  expect(sortGuests(guests, "alpha").map((g) => g.id)).toEqual(["2", "4", "1", "3"]);
  expect(sortGuests(guests, "rsvp").map((g) => g.id)).toEqual(["2", "4", "1", "3"]);
});

test("фільтри поєднуються через «І»", () => {
  expect(filterGuests(guests, { ...EMPTY_FILTERS, side: "BRIDE" }, "recent").map((g) => g.id)).toEqual(["3", "1"]);
  expect(filterGuests(guests, { ...EMPTY_FILTERS, side: "BRIDE", age: "child" }, "recent").map((g) => g.id)).toEqual(["3"]);
  expect(filterGuests(guests, { ...EMPTY_FILTERS, invite: "invited" }, "recent").map((g) => g.id)).toEqual(["4", "2"]);
});

test("пошук без регістру й апострофів, по всьому списку", () => {
  expect(searchGuests(guests, normalizeSearchText("ДЯЧЕНКО"), "recent").map((g) => g.id)).toEqual(["4"]);
  expect(searchGuests(guests, "", "recent")).toEqual([]);
});

test("лічильники для шторки фільтрів", () => {
  const counts = countGuests(guests);
  expect(counts.side).toEqual({ all: 4, BRIDE: 2, GROOM: 1 });
  expect(counts.invite).toEqual({ all: 4, not_invited: 2, invited: 2 });
  expect(counts.rsvp).toEqual({ all: 4, YES: 1, NO: 1, MAYBE: 1, PENDING: 1 });
  expect(counts.age).toEqual({ all: 4, adult: 3, child: 1 });
});

test("кількість активних фільтрів для бейджа", () => {
  expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
  expect(activeFilterCount({ ...EMPTY_FILTERS, side: "GROOM", rsvp: "YES" })).toBe(2);
});

test("номер телефону без позначки запрошення — ще не запрошений", () => {
  const withPhone = [guest({ id: "9", name: "Віка", phone: "+380950000000" })];
  expect(countGuests(withPhone).invite).toEqual({ all: 1, not_invited: 1, invited: 0 });
});
