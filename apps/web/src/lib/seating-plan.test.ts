import { describe, expect, it } from "vitest";

import type { SeatingGuestsDraft, SeatingTablesDraft } from "@/lib/seating-draft";
import {
  COUPLE_KEYS,
  NO_PLAN_FILTERS,
  SEAT_GAP,
  autoSeat,
  buildTables,
  colorForAssign,
  coupleGuests,
  dropMissingGuests,
  filterPlanGuests,
  guestSeats,
  hydratePlan,
  planFilterCounts,
  planPayload,
  seatNameClass,
  seatNamePlacement,
  seatOffset,
  tableBodySize,
  tableListShape,
  type PlanFlatGuest,
  type PlanTable,
} from "@/lib/seating-plan";

const tablesDraft = (over: Partial<SeatingTablesDraft> = {}): SeatingTablesDraft => ({
  hasPresidium: true,
  presidiumSeats: 6,
  format: "round",
  roundTableCount: "2",
  roundSeatsPerTable: "4",
  longTableCount: "",
  longSeatsPerTable: "",
  hasKidsTable: true,
  kidsTableCount: "",
  kidsTableShape: "round",
  ...over,
});

const guest = (key: string, over: Partial<PlanFlatGuest> = {}): PlanFlatGuest => ({
  key,
  guestId: key,
  name: key,
  isPlusOne: false,
  isChild: false,
  childNeed: null,
  side: "BRIDE",
  rsvpStatus: "YES",
  linkedKey: null,
  clusterKey: key,
  ...over,
});

const guestsDraft = (over: Partial<SeatingGuestsDraft> = {}): SeatingGuestsDraft => ({
  groups: [{ id: "g1", name: "Друзі" }],
  assignments: {},
  detachedKeys: [],
  ...over,
});

const seatedKeys = (table: PlanTable) => table.seats.flatMap((s) => (s.guestKey ? [s.guestKey] : []));

describe("buildTables", () => {
  it("president, numbered round tables and a kids table", () => {
    const tables = buildTables(tablesDraft());
    expect(tables.map((t) => [t.kind, t.label, t.seats.length])).toEqual([
      ["presidium", "Президіум", 6],
      ["round", "Стіл 1", 4],
      ["round", "Стіл 2", 4],
      ["kids", "Дитячий стіл", 8],
    ]);
  });

  it("defaults to three round tables of ten and two long tables of eighteen", () => {
    expect(buildTables(tablesDraft({ roundTableCount: "", roundSeatsPerTable: "" })).filter((t) => t.kind === "round"))
      .toHaveLength(3);
    const long = buildTables(
      tablesDraft({ format: "long", roundTableCount: "", hasPresidium: false, hasKidsTable: false }),
    );
    expect(long.map((t) => [t.kind, t.seats.length])).toEqual([
      ["long", 18],
      ["long", 18],
    ]);
  });
});

describe("autoSeat", () => {
  it("puts the couple in the presidium centre and fills by group", () => {
    const flat = [...coupleGuests("Оля", "Петро"), guest("a"), guest("b"), guest("kid", { isChild: true })];
    const draft = guestsDraft({ assignments: { a: "g1", kid: "kids" } });
    const [pres, round1, , kids] = autoSeat(buildTables(tablesDraft()), flat, draft);
    expect(pres.seats[2].guestKey).toBe(COUPLE_KEYS[0]);
    expect(pres.seats[3].guestKey).toBe(COUPLE_KEYS[1]);
    expect(seatedKeys(round1)).toEqual(["a", "b"]);
    expect(seatedKeys(kids)).toEqual(["kid"]);
  });

  it("with `only` seats a new child next to their parent and leaves adults alone", () => {
    const parent = guest("p");
    const child = guest("c", { isChild: true, childNeed: "with_parents", clusterKey: "p" });
    const tables = buildTables(tablesDraft({ hasPresidium: false, hasKidsTable: false }));
    tables[0].seats[0].guestKey = "p";
    const next = autoSeat(tables, [parent, child, guest("x")], guestsDraft(), new Set(["c", "x"]));
    expect(seatedKeys(next[0])).toEqual(["p", "c"]);
    expect(next.flatMap(seatedKeys)).not.toContain("x");
  });
});

describe("hydratePlan", () => {
  const draft = { tables: tablesDraft({ hasKidsTable: false }), guests: guestsDraft() };

  it("builds and seats everybody without a stored plan", () => {
    const flat = [guest("a"), guest("b")];
    const { tables, known } = hydratePlan(null, flat, flat, draft);
    expect(tables.flatMap(seatedKeys).sort()).toEqual([...COUPLE_KEYS, "a", "b"]);
    expect([...known].sort()).toEqual(["a", "b"]);
  });

  it("keeps a stored plan and only adds unknown guests to known", () => {
    const stored = buildTables(draft.tables);
    stored[1].seats[0].guestKey = "a";
    const flat = [guest("a"), guest("b")];
    const { tables, known } = hydratePlan({ tables: stored, knownKeys: ["a"] }, flat, flat, draft);
    expect(tables[1].seats[0].guestKey).toBe("a");
    // «b» — дорослий: сам не сідає, але план його вже «бачив».
    expect(tables.flatMap(seatedKeys)).not.toContain("b");
    expect(known.has("b")).toBe(true);
  });
});

describe("plan bookkeeping", () => {
  it("drops seats of guests that are gone", () => {
    const tables = buildTables(tablesDraft({ hasPresidium: false, hasKidsTable: false }));
    tables[0].seats[0].guestKey = "gone";
    expect(dropMissingGuests(tables, [guest("a")])[0].seats[0].guestKey).toBeNull();
    const clean = buildTables(tablesDraft());
    expect(dropMissingGuests(clean, [])).toBe(clean);
  });

  it("payload forgets deleted guests in knownKeys", () => {
    const known = new Set(["a", "gone"]);
    expect(planPayload([], known, [guest("a")]).knownKeys).toEqual(["a"]);
  });
});

describe("filters", () => {
  const tables = buildTables(tablesDraft({ hasPresidium: false, hasKidsTable: false }));
  tables[0].seats[0].guestKey = "a";
  const flat = [guest("Анна", { key: "a" }), guest("b", { side: "GROOM" }), guest("c", { side: "BOTH" })];
  const seatOf = guestSeats(tables, new Map([["c", "a"]]));
  const assignments = { b: "g1" };

  it("child in a high chair sits where their adult sits", () => {
    expect(seatOf.get("c")).toEqual(seatOf.get("a"));
  });

  it("filters by query, seat, group, side and table", () => {
    const run = (query: string, f: Partial<typeof NO_PLAN_FILTERS>) =>
      filterPlanGuests(flat, query, { ...NO_PLAN_FILTERS, ...f }, seatOf, assignments, new Set()).map((g) => g.key);
    expect(run("анн", {})).toEqual(["a"]);
    expect(run("", { seat: "unseated" })).toEqual(["b"]);
    expect(run("", { group: "g1" })).toEqual(["b"]);
    expect(run("", { side: "BOTH" })).toEqual(["c"]);
    expect(run("", { table: tables[0].id })).toEqual(["a", "c"]);
  });

  it("counts every bucket", () => {
    const counts = planFilterCounts(flat, seatOf, assignments, [{ id: "g1", name: "Друзі" }], tables, {
      hasPresidium: false,
      hasKidsTable: true,
    });
    expect(counts.seat).toEqual({ all: 3, seated: 2, unseated: 1 });
    expect(counts.side).toEqual({ all: 3, BRIDE: 1, GROOM: 1, BOTH: 1 });
    expect(counts.group).toEqual({ all: 3, g1: 1, kids: 0 });
    expect(counts.table[tables[0].id]).toBe(2);
  });
});

describe("geometry", () => {
  const table = (over: Partial<PlanTable>): PlanTable => ({
    id: "t",
    kind: "round",
    label: "Стіл",
    x: 0,
    y: 0,
    seats: Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, guestKey: null })),
    ...over,
  });

  it("round seats sit on a ring outside the body", () => {
    const t = table({});
    const { w } = tableBodySize(t);
    const top = seatOffset(t, 0);
    expect(top.x).toBeCloseTo(w / 2);
    expect(top.y).toBeCloseTo(-SEAT_GAP);
    const right = seatOffset(t, 2);
    expect(right.x).toBeCloseTo(w + SEAT_GAP);
  });

  it("long tables have a top and a bottom row at 10–90%", () => {
    const t = table({ kind: "long" });
    const { w, h } = tableBodySize(t);
    expect(seatOffset(t, 0)).toEqual({ x: 0.1 * w, y: -SEAT_GAP });
    expect(seatOffset(t, 7)).toEqual({ x: 0.9 * w, y: h + SEAT_GAP });
  });

  it("name placement matches the web classes", () => {
    const round = table({});
    expect(seatNamePlacement(round, 0)).toEqual({ side: "top", alt: false, wrap: false });
    expect(seatNameClass(round, 2)).toBe(" is-right is-wrap");
    expect(seatNameClass(round, 4)).toBe("");
    const long = table({ kind: "long" });
    expect(seatNameClass(long, 1)).toBe(" is-top is-alt");
    expect(seatNameClass(long, 4)).toBe("");
  });

  it("list shape icon", () => {
    expect(tableListShape(table({ kind: "presidium" }))).toBeNull();
    expect(tableListShape(table({ kind: "kids", shape: "long" }))).toBe("long");
    expect(tableListShape(table({ kind: "kids" }))).toBe("round");
  });

  it("group colours", () => {
    expect(colorForAssign("presidium", [])).toBe("#6B7280");
    expect(colorForAssign(null, [])).toBe("#9CA3AF");
  });
});
