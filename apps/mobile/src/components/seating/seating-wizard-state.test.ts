import type { SeatingGuestAssign } from "@/lib/seating-draft";
import { SEATING_GROUP_COLORS, type SeatingFlatGuest } from "@/lib/seating-guests";

import {
  assignBadge,
  assignOptions,
  clearGroupAssignments,
  digitsOnly,
  emptyTablesForm,
  fillDefaultAssignments,
  guestsPhrase,
  showAssign,
  toTablesDraft,
} from "./seating-wizard-state";

function row(patch: Partial<SeatingFlatGuest> & Pick<SeatingFlatGuest, "key">): SeatingFlatGuest {
  return {
    guestId: patch.key,
    name: patch.key,
    isPlusOne: false,
    linkedTo: null,
    isChild: false,
    childNeed: null,
    toKidsTable: false,
    side: "BRIDE",
    rsvpStatus: "YES",
    ...patch,
  };
}

describe("toTablesDraft", () => {
  it("перетворює кількість місць президіуму на число", () => {
    expect(toTablesDraft({ ...emptyTablesForm(), presidiumSeats: "8" }).presidiumSeats).toBe(8);
    expect(toTablesDraft({ ...emptyTablesForm(), presidiumSeats: "" }).presidiumSeats).toBe(0);
  });

  it("лишає решту полів як є", () => {
    const form = { ...emptyTablesForm(), format: "mixed" as const, roundTableCount: "5" };
    expect(toTablesDraft(form)).toMatchObject({ format: "mixed", roundTableCount: "5", hasKidsTable: true });
  });
});

describe("digitsOnly", () => {
  it("прибирає все, крім цифр", () => {
    expect(digitsOnly("1 2,3-a")).toBe("123");
  });
});

describe("fillDefaultAssignments", () => {
  const rows = [row({ key: "a" }), row({ key: "kid", isChild: true, toKidsTable: true })];

  it("дитина йде за дитячий стіл, якщо він є", () => {
    expect(fillDefaultAssignments({}, rows, true)).toEqual({ a: null, kid: "kids" });
  });

  it("без дитячого столу дитина без групи", () => {
    expect(fillDefaultAssignments({}, rows, false)).toEqual({ a: null, kid: null });
  });

  it("не чіпає вже призначених і повертає той самий обʼєкт, якщо нічого не змінилось", () => {
    const prev: Record<string, SeatingGuestAssign> = { a: "grp-1", kid: null };
    expect(fillDefaultAssignments(prev, rows, true)).toBe(prev);
  });
});

describe("clearGroupAssignments", () => {
  it("знімає лише видалену групу", () => {
    expect(clearGroupAssignments({ a: "g1", b: "g2", c: "kids" }, "g1")).toEqual({ a: null, b: "g2", c: "kids" });
  });
});

describe("assignBadge", () => {
  const groups = [
    { id: "g1", name: "Друзі" },
    { id: "g2", name: "Колеги" },
  ];

  it("порожнє, президіум і дитячий стіл", () => {
    expect(assignBadge(null, groups)).toEqual({ kind: "empty", label: "Обрати групу" });
    expect(assignBadge("presidium", groups).label).toBe("Президіум");
    expect(assignBadge("kids", groups).label).toBe("Дитячий стіл");
  });

  it("колір групи — за порядком", () => {
    expect(assignBadge("g2", groups)).toEqual({ kind: "group", label: "Колеги", color: SEATING_GROUP_COLORS[1] });
  });

  it("група без назви чи видалена — як порожнє", () => {
    expect(assignBadge("gone", groups).kind).toBe("empty");
  });
});

describe("assignOptions", () => {
  it("президіум і дитячий стіл — лише якщо вони є", () => {
    const groups = [{ id: "g1", name: "Друзі" }];
    expect(assignOptions(groups, false, false).map((o) => o.value)).toEqual([null, "g1"]);
    expect(assignOptions(groups, true, true).map((o) => o.value)).toEqual([null, "g1", "presidium", "kids"]);
  });
});

describe("showAssign", () => {
  const mate = row({ key: "b", linkedTo: "a", isPlusOne: true });

  it("голова ланцюжка завжди з плашкою", () => {
    expect(showAssign(row({ key: "a" }), false, {})).toBe(true);
  });

  it("приєднаний — лише з призначенням або коли голова за дитячим столом", () => {
    expect(showAssign(mate, true, { a: "g1", b: null })).toBe(false);
    expect(showAssign(mate, true, { a: "g1", b: "g1" })).toBe(true);
    expect(showAssign(mate, true, { a: "kids", b: null })).toBe(true);
  });
});

describe("guestsPhrase", () => {
  it("відмінює слово «гість»", () => {
    expect(guestsPhrase(1)).toBe("1 гість");
    expect(guestsPhrase(3)).toBe("3 гості");
    expect(guestsPhrase(5)).toBe("5 гостей");
    expect(guestsPhrase(12)).toBe("12 гостей");
    expect(guestsPhrase(21)).toBe("21 гість");
  });
});
