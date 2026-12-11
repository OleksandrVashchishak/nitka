import { describe, expect, it } from "vitest";

import type { SeatingGuestsDraft, SeatingTablesDraft } from "@/lib/seating-draft";
import {
  COUPLE_KEYS,
  NO_PLAN_FILTERS,
  SEAT_GAP,
  addPlanTables,
  autoSeat,
  chainMates,
  detachTarget,
  freeGuestAtTable,
  freeGuestCluster,
  groupLabelFor,
  guestPopoverInfo,
  parsePositiveInt,
  replaceAtTable,
  swapSeatGuests,
  tableNumber,
  conflictSwapUnits,
  moveTable,
  pickableGuests,
  placeFreeingUnit,
  seatsWord,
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
  seatNamePlacementOnMap,
  keepPlanInBounds,
  moveTableFree,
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

  it("puts round tables in rows of five and the kids table below the last row", () => {
    const tables = buildTables(tablesDraft({ hasPresidium: false, roundTableCount: "12" }));
    const round = tables.filter((t) => t.kind === "round");
    expect(round.map((t) => [t.x, t.y])).toEqual([
      [80, 40], [340, 40], [600, 40], [860, 40], [1120, 40],
      [80, 300], [340, 300], [600, 300], [860, 300], [1120, 300],
      [80, 560], [340, 560],
    ]);
    expect(tables.find((t) => t.kind === "kids")?.y).toBe(780);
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

  it("keeps a family at one table instead of splitting it at the table edge", () => {
    const flat = [
      guest("a"),
      guest("b"),
      guest("c"),
      guest("mum"),
      guest("dad", { clusterKey: "mum" }),
      guest("son", { clusterKey: "mum" }),
      guest("d"),
    ];
    const tables = buildTables(tablesDraft({ hasPresidium: false, hasKidsTable: false }));
    const [round1, round2] = autoSeat(tables, flat, guestsDraft());
    expect(seatedKeys(round1)).toEqual(["a", "b", "c", "d"]);
    expect(seatedKeys(round2)).toEqual(["mum", "dad", "son"]);
  });

  it("seats an ungrouped child at the table of their grouped parents", () => {
    const flat = [guest("x"), guest("mum"), guest("son", { clusterKey: "mum" })];
    const draft = guestsDraft({ assignments: { mum: "g1" } });
    const tables = buildTables(tablesDraft({ hasPresidium: false, hasKidsTable: false, roundSeatsPerTable: "2" }));
    const [round1] = autoSeat(tables, flat, draft);
    expect(seatedKeys(round1)).toEqual(["mum", "son"]);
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

  it("on the map a long table turned upright puts names on the outer sides", () => {
    const upright = table({ kind: "long", rotation: 90 });
    // Верхній ряд після повороту на 90° — праворуч, нижній — ліворуч.
    expect(seatNamePlacementOnMap(upright, 0)).toEqual({ side: "right", alt: false, wrap: true });
    expect(seatNamePlacementOnMap(upright, 7)).toEqual({ side: "left", alt: false, wrap: true });
    expect(seatNameClass(upright, 1, true)).toBe(" is-right is-wrap");
    // До 45° ряд ще горизонтальний — імена над / під місцем.
    const tilted = table({ kind: "long", rotation: 30 });
    expect(seatNamePlacementOnMap(tilted, 1)).toEqual(seatNamePlacement(tilted, 1));
  });

  it("a table dragged past the left / top edge shifts the whole plan back in", () => {
    const a = table({ id: "a", x: 240, y: 240 });
    const b = table({ id: "b", x: 480, y: 240 });
    const moved = moveTableFree([a, b], "a", -120, 240);
    expect(moved[0].x).toBe(-120);
    const fixed = keepPlanInBounds(moved);
    const dx = fixed[0].x - moved[0].x;
    expect(dx).toBeGreaterThan(0);
    expect(fixed[1].x - b.x).toBe(dx);
    expect(fixed[0].y).toBe(240);
    // План уже в межах — масив той самий.
    expect(keepPlanInBounds([a, b])).toEqual([a, b]);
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

describe("посадка гостя", () => {
  const roundTable = (id: string, keys: (string | null)[]): PlanTable => ({
    id,
    kind: "round",
    label: id,
    x: 0,
    y: 0,
    rotation: 0,
    seats: keys.map((guestKey, i) => ({ id: `${id}-s${i}`, guestKey })),
  });
  const kidsTable = (id: string, keys: (string | null)[]): PlanTable => ({ ...roundTable(id, keys), kind: "kids" });

  const flat = [
    guest("anna", { clusterKey: "c1" }),
    guest("petro", { clusterKey: "c1" }),
    guest("kid", { clusterKey: "c1", isChild: true, childNeed: "with_parents" }),
    guest("baby", { clusterKey: "c1", isChild: true, childNeed: "high_chair" }),
    guest("olena", { clusterKey: "c2" }),
    guest("ivan", { clusterKey: "c3" }),
    guest("maria", { clusterKey: "c3" }),
  ];
  const guestMap = new Map(flat.map((g) => [g.key, g]));
  const ctx = (tables: PlanTable[], over: { detached?: string[] } = {}) => ({
    flat,
    guestMap,
    tables,
    seatOf: guestSeats(tables, new Map([["baby", "anna"]])),
    detachedKeys: new Set(over.detached ?? []),
    chairHost: new Map([["baby", "anna"]]),
  });

  it("chainMates: партнер і діти без крісла; від’єднаний і дитина — без ланцюжка", () => {
    const tables = [roundTable("t1", [null, null])];
    expect(chainMates("anna", ctx(tables))).toEqual(["petro", "kid"]);
    expect(chainMates("anna", ctx(tables, { detached: ["anna"] }))).toEqual([]);
    expect(chainMates("anna", ctx(tables, { detached: ["petro"] }))).toEqual(["kid"]);
    expect(chainMates("kid", ctx(tables))).toEqual([]);
  });

  it("chainMates: дитина за дитячим столом лишається там", () => {
    const tables = [roundTable("t1", [null]), kidsTable("k1", ["kid"])];
    expect(chainMates("anna", ctx(tables))).toEqual(["petro"]);
  });

  it("conflictSwapUnits: гості стола з ланцюжками, яких вистачить звільнити", () => {
    const tables = [roundTable("t1", [null, "ivan", "maria", "olena"])];
    const conflict = { tableId: "t1", seatId: "t1-s0", guestKey: "anna", mateKeys: ["petro", "kid"], available: 1 };
    const matesOf = (k: string) => chainMates(k, ctx(tables));
    // Бракує 2 місць: Олена сама — замало, Іван із Марією — якраз.
    expect(conflictSwapUnits(conflict, tables, matesOf)).toEqual([["ivan", "maria"]]);
  });

  it("placeFreeingUnit: звільняє групу й садить ланцюжок поруч", () => {
    const tables = [roundTable("t1", [null, "ivan", "maria", "olena"])];
    const conflict = { tableId: "t1", seatId: "t1-s0", guestKey: "anna", mateKeys: ["petro", "kid"], available: 1 };
    const outcome = placeFreeingUnit(tables, conflict, ["ivan", "maria"]);
    expect(outcome.status).toBe("placed");
    if (outcome.status !== "placed") return;
    expect(outcome.tables[0].seats.map((s) => s.guestKey)).toEqual(["anna", "petro", "kid", "olena"]);
  });

  it("pickableGuests: без місця, без крісла, пошук, група й сторона", () => {
    const tables = [roundTable("t1", ["anna", null])];
    const seatOf = guestSeats(tables, new Map([["baby", "anna"]]));
    const chairHost = new Map([["baby", "anna"]]);
    const all = pickableGuests(flat, "", { group: "all", side: "all" }, seatOf, chairHost, {}, new Set());
    expect(all.map((g) => g.key)).toEqual(["petro", "kid", "olena", "ivan", "maria"]);
    expect(
      pickableGuests(flat, "MAR", { group: "all", side: "all" }, seatOf, chairHost, {}, new Set()).map((g) => g.key),
    ).toEqual(["maria"]);
    expect(
      pickableGuests(flat, "", { group: "g1", side: "all" }, seatOf, chairHost, { olena: "g1" }, new Set()).map(
        (g) => g.key,
      ),
    ).toEqual(["olena"]);
    expect(pickableGuests(flat, "", { group: "all", side: "GROOM" }, seatOf, chairHost, {}, new Set())).toEqual([]);
  });

  it("moveTable: снап до сітки, не нижче нуля; без змін — той самий масив", () => {
    const tables = [roundTable("t1", [])];
    const moved = moveTable(tables, "t1", 37, -20);
    expect(moved[0]).toMatchObject({ x: 48, y: 0 });
    expect(moveTable(moved, "t1", 50, 5)).toBe(moved);
  });

  it("seatsWord", () => {
    expect([1, 2, 5, 11, 21, 22, 12].map(seatsWord)).toEqual([
      "місце",
      "місця",
      "місць",
      "місць",
      "місце",
      "місця",
      "місць",
    ]);
  });
});

describe("дії зі столами й гостями", () => {
  const roundTable = (id: string, keys: (string | null)[], over: Partial<PlanTable> = {}): PlanTable => ({
    id,
    kind: "round",
    label: id,
    x: 0,
    y: 0,
    rotation: 0,
    seats: keys.map((guestKey, i) => ({ id: `${id}-s${i}`, guestKey })),
    ...over,
  });
  const flat = [
    guest("anna", { clusterKey: "c1", linkedKey: null, name: "Анна Мельник" }),
    guest("petro", { clusterKey: "c1", linkedKey: "anna", isPlusOne: true, name: "Петро Мельник" }),
    guest("olena", { clusterKey: "c2", name: "Олена Коваль" }),
    guest("ivan", { clusterKey: "c3", name: "Іван Бойко" }),
    guest("baby", { clusterKey: "c1", isChild: true, childNeed: "high_chair", name: "Соня" }),
  ];
  const guestMap = new Map(flat.map((g) => [g.key, g]));

  it("addPlanTables: номери далі за наявні, без повторів назв", () => {
    const tables = [roundTable("a", [], { label: "Стіл 1" }), roundTable("b", [], { label: "Стіл 3" })];
    const next = addPlanTables(tables, "round", 2, 6);
    expect(next.slice(2).map((t) => t.label)).toEqual(["Стіл 4", "Стіл 5"]);
    expect(next[2].seats).toHaveLength(6);
    // Нові — під планом і не один на одному.
    const bottom = Math.max(...tables.map((t) => t.y + tableBodySize(t).h));
    expect(next[2].y).toBeGreaterThan(bottom);
    expect(next[3].x).toBeGreaterThan(next[2].x + tableBodySize(next[2]).w);
    expect(addPlanTables([], "kids", 1, 4)[0]).toMatchObject({ label: "Дитячий стіл", shape: "round" });
    expect(parsePositiveInt(" 7 ")).toBe(7);
    expect(parsePositiveInt("0")).toBeNull();
    expect(parsePositiveInt("")).toBeNull();
  });

  it("freeGuestAtTable: ланцюжок встає лише зі свого стола; від’єднаний — сам", () => {
    const tables = [roundTable("t1", ["anna", "petro", "olena"]), roundTable("t2", ["ivan"])];
    expect(freeGuestAtTable(tables, "anna", flat, new Set())[0].seats.map((s) => s.guestKey)).toEqual([null, null, "olena"]);
    expect(freeGuestAtTable(tables, "anna", flat, new Set(["anna"]))[0].seats.map((s) => s.guestKey)).toEqual([
      null,
      "petro",
      "olena",
    ]);
    expect(freeGuestAtTable(tables, "nobody", flat, new Set())).toBe(tables);
    const split = [roundTable("t1", ["anna"]), roundTable("t2", ["petro"])];
    expect(freeGuestCluster(split, "anna", flat, new Set()).flatMap((t) => t.seats.map((s) => s.guestKey))).toEqual([
      null,
      null,
    ]);
  });

  it("swapSeatGuests і replaceAtTable", () => {
    const tables = [roundTable("t1", ["anna", "olena"]), roundTable("t2", ["ivan"])];
    expect(swapSeatGuests(tables, "anna", "ivan").map((t) => t.seats[0].guestKey)).toEqual(["ivan", "anna"]);
    const out = replaceAtTable(tables, "t1", "olena", "ivan");
    expect(out?.tables.map((t) => t.seats.map((s) => s.guestKey))).toEqual([["anna", "ivan"], [null]]);
    expect(replaceAtTable(tables, "t1", "petro", "ivan")).toBeNull();
    expect(tableNumber(roundTable("x", [], { label: "Стіл 3" }))).toBe("3");
    expect(tableNumber(roundTable("x", [], { label: "Президіум" }))).toBe("Президіум");
  });

  it("guestPopoverInfo: група, стіл, сусіди для обміну, зв’язок, крісло", () => {
    const tables = [roundTable("t1", ["anna", "olena", "ivan"], { label: "Стіл 1" })];
    const chairHost = new Map([["baby", "anna"]]);
    const ctx = {
      guestMap,
      tables,
      seatOf: guestSeats(tables, chairHost),
      detachedKeys: new Set<string>(),
      chairHost,
      guests: guestsDraft({ assignments: { olena: "g1", petro: "presidium" } }),
    };
    const olena = guestPopoverInfo("olena", ctx);
    expect(olena).toMatchObject({ groupLabel: "Друзі", tableLabel: "Стіл 1", linkedName: null });
    expect(olena?.swapCandidates.map((c) => c.key)).toEqual(["anna", "ivan"]);
    // круглий стіл замикається: сусіди Анни — Іван і Олена
    expect(guestPopoverInfo("anna", ctx)?.swapCandidates.map((c) => c.key)).toEqual(["ivan", "olena"]);
    const petro = guestPopoverInfo("petro", ctx);
    expect(petro).toMatchObject({ tableLabel: null, linkedName: "Анна Мельник", groupLabel: "Президіум" });
    expect(guestPopoverInfo("baby", ctx)).toMatchObject({
      inHighChair: true,
      childSeatLabel: "дитяче крісло біля Анна Мельник",
      swapCandidates: [],
    });
    expect(guestPopoverInfo("petro", { ...ctx, detachedKeys: new Set(["petro"]) })?.linkedName).toBeNull();
    expect(groupLabelFor("ivan", ctx.guests)).toBeNull();
    expect(detachTarget(guestMap.get("petro")!)).toBe("petro");
    expect(detachTarget(guest("x", { linkedKey: "y" }))).toBe("y");
    expect(detachTarget(guestMap.get("anna")!)).toBeNull();
  });
});
