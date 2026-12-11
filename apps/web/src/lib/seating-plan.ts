// Чиста логіка плану розсадки (seating-plan.tsx): столи з чернетки, автопосадка,
// геометрія місць і імен, фільтри списку гостей. Без React і DOM — її бере й мобілка.
import type { ChildNeed } from "@/lib/guest-party";
import type { Guest, RsvpStatus } from "@/lib/guests-api";
import {
  defaultShapedSeatCount,
  shapedSeatPosition,
  tableBodyDims,
  type SeatTableKind,
} from "@/lib/seat-layout";
import type { SeatingPlanPayload } from "@/lib/seating-api";
import type {
  SeatingGuestAssign,
  SeatingGuestGroup,
  SeatingGuestsDraft,
  SeatingTablesDraft,
} from "@/lib/seating-draft";
import {
  SEATING_GROUP_COLORS,
  childGoesToKidsTable,
  flattenSeatingGuests,
  orderDetachedLast,
} from "@/lib/seating-guests";
import { placeGuest, seatDistance, type PlaceOutcome } from "@/lib/seating-place";

export const GRID = 24;
/** Padding past the farthest table edge before canvas ends. */
export const CANVAS_PAD = 48;
/** Seats stick out past the table body. */
export const SEAT_BLEED = 28;
/** Відступ центру стільця від краю столу (стілець 26px + зазор). */
export const SEAT_GAP = 22;
/** Ширина імені збоку від місця за замовчуванням (як у CSS). */
export const SIDE_NAME_MAX = 64;
/** Вужче — ім’я не показуємо (лишається підказка при наведенні). */
export const SIDE_NAME_MIN = 22;
export const SEAT_RADIUS = 13;
/** Зазор між новими столами й тим, що вже стоїть на плані. */
const NEW_TABLE_GAP = 48;

export const HIDDEN_GROUP_COLOR = "#D9D9D9";
export const PRESIDIUM_COLOR = "#6B7280";
export const KIDS_COLOR = "#E07A9A";
export const NO_GROUP_COLOR = "#9CA3AF";

export type PlanFlatGuest = {
  key: string;
  guestId: string;
  name: string;
  isPlusOne: boolean;
  isChild: boolean;
  childNeed: ChildNeed | null;
  side: Guest["side"];
  rsvpStatus: RsvpStatus;
  linkedKey: string | null;
  /** Ключ кластера (корінь групи) — для смуги зліва у списку. */
  clusterKey: string;
};

export type PlanSeat = {
  id: string;
  guestKey: string | null;
};

export type PlanTable = {
  id: string;
  kind: SeatTableKind;
  /** Visual layout for kids tables (round vs long). */
  shape?: "round" | "long";
  label: string;
  x: number;
  y: number;
  /** Degrees clockwise. */
  rotation?: number;
  seats: PlanSeat[];
};

export function planUid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function snap(n: number) {
  return Math.max(0, Math.round(n / GRID) * GRID);
}

export function isRoundTable(table: Pick<PlanTable, "kind" | "shape">) {
  return table.kind === "round" || (table.kind === "kids" && table.shape !== "long");
}

export function tableBodySize(table: PlanTable): { w: number; h: number } {
  const { w, h } = tableBodyDims(table.kind, table.shape, table.seats.length);
  return { w, h };
}

/** Поле довкола столів у «Зберегти PDF». */
export const PLAN_PRINT_MARGIN = 80;

/**
 * Рамка друку плану («Зберегти PDF»): столи з урахуванням повороту + поле.
 * dx/dy — зсув, на який треба посунути полотно, щоб рамка почалась з (0, 0).
 */
export function planPrintBounds(
  tables: PlanTable[],
  margin = PLAN_PRINT_MARGIN,
): { width: number; height: number; dx: number; dy: number } {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const table of tables) {
    const { w, h } = tableBodySize(table);
    const rot = Math.abs(table.rotation ?? 0) % 180;
    const rad = (rot * Math.PI) / 180;
    const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
    const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    const cx = table.x + w / 2;
    const cy = table.y + h / 2;
    minX = Math.min(minX, cx - bw / 2);
    minY = Math.min(minY, cy - bh / 2);
    maxX = Math.max(maxX, cx + bw / 2);
    maxY = Math.max(maxY, cy + bh / 2);
  }
  return {
    width: Math.ceil(maxX - minX + margin * 2),
    height: Math.ceil(maxY - minY + margin * 2),
    dx: Math.round(margin - minX),
    dy: Math.round(margin - minY),
  };
}

/** Content box the canvas must cover (tables + seat bleed + pad). */
export function canvasContentSize(tables: PlanTable[]): { width: number; height: number } {
  let maxRight = 0;
  let maxBottom = 0;
  for (const table of tables) {
    const { w, h } = tableBodySize(table);
    const rot = Math.abs(table.rotation ?? 0) % 180;
    if (rot > 5 && rot < 175) {
      const rad = (rot * Math.PI) / 180;
      const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
      const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
      const cx = table.x + w / 2;
      const cy = table.y + h / 2;
      maxRight = Math.max(maxRight, cx + bw / 2 + SEAT_BLEED);
      maxBottom = Math.max(maxBottom, cy + bh / 2 + SEAT_BLEED);
    } else {
      maxRight = Math.max(maxRight, table.x + w + SEAT_BLEED);
      maxBottom = Math.max(maxBottom, table.y + h + SEAT_BLEED);
    }
  }
  return {
    width: Math.ceil(maxRight + CANVAS_PAD),
    height: Math.ceil(maxBottom + CANVAS_PAD),
  };
}

export function defaultTableLabel(kind: PlanTable["kind"], numbered: number) {
  if (kind === "presidium") return "Президіум";
  if (kind === "kids") return "Дитячий стіл";
  if (kind === "t-shape") return `Т-форма ${numbered}`;
  if (kind === "p-shape") return `П-форма ${numbered}`;
  return `Стіл ${numbered}`;
}

export function seatInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

/** Рядки плану зі спільного списку: голова ланцюжка посилається на першого члена, решта — на голову. */
export function flattenPlanGuests(guests: Guest[]): PlanFlatGuest[] {
  const rows = flattenSeatingGuests(guests);
  const firstMate = new Map<string, string>();
  for (const r of rows) {
    if (r.linkedTo && !firstMate.has(r.linkedTo)) firstMate.set(r.linkedTo, r.key);
  }
  return rows.map((r) => ({
    key: r.key,
    guestId: r.guestId,
    name: r.name,
    isPlusOne: r.isPlusOne,
    isChild: r.isChild,
    childNeed: r.childNeed,
    side: r.side,
    rsvpStatus: r.rsvpStatus,
    linkedKey: r.linkedTo ?? firstMate.get(r.key) ?? null,
    clusterKey: r.linkedTo ?? r.key,
  }));
}

/** Наречені не є гостями в БД — віртуальні рядки, щоб саджати їх за президіум. */
export const COUPLE_GUEST_ID = "__couple__";
export const COUPLE_KEYS = ["__couple__:1", "__couple__:2"] as const;

export function coupleGuests(partnerOneName: string, partnerTwoName: string): PlanFlatGuest[] {
  const one = partnerOneName.trim() || "Наречена";
  const two = partnerTwoName.trim() || "Наречений";
  const rows: Pick<PlanFlatGuest, "key" | "name" | "side" | "linkedKey">[] = [
    { key: COUPLE_KEYS[0], name: one, side: "BRIDE", linkedKey: COUPLE_KEYS[1] },
    { key: COUPLE_KEYS[1], name: two, side: "GROOM", linkedKey: COUPLE_KEYS[0] },
  ];
  return rows.map((g) => ({
    ...g,
    clusterKey: COUPLE_KEYS[0],
    guestId: COUPLE_GUEST_ID,
    isPlusOne: false,
    isChild: false,
    childNeed: null,
    rsvpStatus: "YES" as RsvpStatus,
  }));
}

/** Free presidium seats ordered from the centre outward. */
export function presidiumCentreSeats(table: PlanTable): PlanSeat[] {
  const mid = (table.seats.length - 1) / 2;
  return table.seats
    .map((seat, i) => ({ seat, d: Math.abs(i - mid), i }))
    .filter(({ seat }) => !seat.guestKey)
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map(({ seat }) => seat);
}

/** Садить наречених за президіум (по центру), якщо вони ще ніде не сидять. */
export function seatCoupleAtPresidium(tables: PlanTable[]): PlanTable[] {
  const seatedKeys = new Set(
    tables.flatMap((t) => t.seats.map((s) => s.guestKey).filter(Boolean)),
  );
  const missing = COUPLE_KEYS.filter((k) => !seatedKeys.has(k));
  const presIndex = tables.findIndex((t) => t.kind === "presidium");
  if (!missing.length || presIndex < 0) return tables;

  const pres = {
    ...tables[presIndex],
    seats: tables[presIndex].seats.map((s) => ({ ...s })),
  };
  const free = presidiumCentreSeats(pres);
  for (const key of missing) {
    const seat = free.shift();
    if (seat) seat.guestKey = key;
    else pres.seats.push({ id: planUid(`seat-${pres.seats.length}`), guestKey: key });
  }
  return tables.map((t, i) => (i === presIndex ? pres : t));
}

function hashStr(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function colorForAssign(assign: SeatingGuestAssign, groups: SeatingGuestGroup[]) {
  if (assign === "presidium") return PRESIDIUM_COLOR;
  if (assign === "kids") return KIDS_COLOR;
  if (typeof assign === "string") {
    const idx = groups.findIndex((g) => g.id === assign);
    return SEATING_GROUP_COLORS[(idx >= 0 ? idx : hashStr(assign)) % SEATING_GROUP_COLORS.length];
  }
  return NO_GROUP_COLOR;
}

export function makeSeats(count: number): PlanSeat[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => ({
    id: planUid(`seat-${i}`),
    guestKey: null,
  }));
}

/**
 * Круглі столи — рядами по ROUND_TABLES_PER_ROW: інакше на 50 столах план витягується
 * в одну смугу ~14 000 px, яку після вписування в екран не прочитати.
 */
const ROUND_TABLES_PER_ROW = 5;
/** Крок між центрами круглих столів (і по горизонталі, і між рядами). */
const ROUND_TABLE_STEP = 260;

export function buildTables(tables: SeatingTablesDraft): PlanTable[] {
  const result: PlanTable[] = [];
  let y = 40;

  if (tables.hasPresidium) {
    result.push({
      id: planUid("pres"),
      kind: "presidium",
      label: "Президіум",
      x: 260,
      y,
      seats: makeSeats(tables.presidiumSeats || 6),
    });
    y += 140;
  }

  const roundCount = Math.max(0, Number.parseInt(tables.roundTableCount, 10) || 0);
  const roundSeats = Math.max(0, Number.parseInt(tables.roundSeatsPerTable, 10) || 10);
  const needsRound =
    tables.format === "round" || tables.format === "mixed" || roundCount > 0;

  if (needsRound) {
    const n = roundCount > 0 ? roundCount : 3;
    for (let i = 0; i < n; i += 1) {
      result.push({
        id: planUid("round"),
        kind: "round",
        label: `Стіл ${result.filter((t) => t.kind !== "presidium" && t.kind !== "kids").length + 1}`,
        x: 80 + (i % ROUND_TABLES_PER_ROW) * ROUND_TABLE_STEP,
        y: y + Math.floor(i / ROUND_TABLES_PER_ROW) * ROUND_TABLE_STEP,
        seats: makeSeats(roundSeats || 10),
      });
    }
    y += (Math.ceil(n / ROUND_TABLES_PER_ROW) - 1) * ROUND_TABLE_STEP + 220;
  }

  const longCount = Math.max(0, Number.parseInt(tables.longTableCount, 10) || 0);
  const longSeats = Math.max(0, Number.parseInt(tables.longSeatsPerTable, 10) || 18);
  const needsLong =
    tables.format === "long" || tables.format === "mixed" || longCount > 0;

  if (needsLong) {
    const n =
      longCount > 0
        ? longCount
        : tables.format === "long" || tables.format === "mixed"
          ? 2
          : 0;
    for (let i = 0; i < n; i += 1) {
      result.push({
        id: planUid("long"),
        kind: "long",
        label: `Стіл ${result.filter((t) => t.kind !== "presidium" && t.kind !== "kids").length + 1}`,
        x: 120 + (i % 2) * 340,
        y: y + Math.floor(i / 2) * 120,
        seats: makeSeats(longSeats || 18),
      });
    }
    if (n > 0) y += Math.ceil(n / 2) * 120 + 40;
  }

  if (tables.format === "p-shape") {
    result.push({
      id: planUid("p"),
      kind: "p-shape",
      label: "П-форма",
      x: 200,
      y,
      seats: makeSeats(defaultShapedSeatCount("p-shape")),
    });
    y += 260;
  }

  if (tables.format === "t-shape") {
    result.push({
      id: planUid("t"),
      kind: "t-shape",
      label: "Т-форма",
      x: 200,
      y,
      seats: makeSeats(defaultShapedSeatCount("t-shape")),
    });
    y += 260;
  }

  if (tables.hasKidsTable) {
    const kidsCount = Math.max(1, Number.parseInt(tables.kidsTableCount, 10) || 1);
    const kidsShape = tables.kidsTableShape === "long" ? "long" : "round";
    const kidsSeats = 8;
    for (let i = 0; i < kidsCount; i += 1) {
      result.push({
        id: planUid("kids"),
        kind: "kids",
        shape: kidsShape,
        label: kidsCount === 1 ? "Дитячий стіл" : `Дитячий стіл ${i + 1}`,
        x: 80 + (i % 4) * 240,
        y: y + Math.floor(i / 4) * (kidsShape === "long" ? 120 : 160),
        seats: makeSeats(kidsSeats),
      });
    }
  }

  // Relabel numbered tables sequentially
  let num = 1;
  return result.map((t) => {
    if (t.kind === "presidium" || t.kind === "kids") return t;
    return { ...t, label: `Стіл ${num++}` };
  });
}

export function autoSeat(
  tables: PlanTable[],
  flat: PlanFlatGuest[],
  draft: SeatingGuestsDraft,
  /** Якщо задано — існуючі місця не чіпаємо, саджаємо лише ці ключі. */
  only?: Set<string>,
): PlanTable[] {
  const next = tables.map((t) => ({
    ...t,
    seats: t.seats.map((s) => ({
      ...s,
      guestKey: only ? s.guestKey : (null as string | null),
    })),
  }));

  const seated = new Set<string>(COUPLE_KEYS);
  if (only) {
    for (const t of next) for (const s of t.seats) if (s.guestKey) seated.add(s.guestKey);
  }

  const clusterOf = new Map(flat.map((g) => [g.key, g.clusterKey]));
  const freeSeats = (t: PlanTable) => t.seats.filter((s) => !s.guestKey).length;

  // Сім'я (один ланцюжок) сідає разом: шукаємо стіл, де вільно на всіх, —
  // спершу той, де вже сидить хтось із них. Не влазить ніде — по одному, як раніше.
  function fill(kind: PlanTable["kind"] | "any", keys: string[]) {
    const fits = (t: PlanTable) =>
      kind === "any" ? t.kind !== "presidium" && t.kind !== "kids" : t.kind === kind;
    const units = new Map<string, string[]>();
    for (const key of keys) {
      if (seated.has(key) || (only && !only.has(key))) continue;
      const cluster = clusterOf.get(key) ?? key;
      const unit = units.get(cluster);
      if (unit) unit.push(key);
      else units.set(cluster, [key]);
    }
    // Спершу ті, чия рідня вже сидить, — щоб чужі не зайняли місце поруч із нею.
    const mateSeated = new Set<string>();
    for (const t of next) {
      for (const s of t.seats) if (s.guestKey) mateSeated.add(clusterOf.get(s.guestKey) ?? s.guestKey);
    }
    const ordered = [...units].sort(
      ([a], [b]) => Number(mateSeated.has(b)) - Number(mateSeated.has(a)),
    );
    for (const [cluster, unit] of ordered) {
      const candidates = next.filter(fits);
      const withMate = candidates.find(
        (t) =>
          freeSeats(t) >= unit.length &&
          t.seats.some((s) => s.guestKey && clusterOf.get(s.guestKey) === cluster),
      );
      const whole = withMate ?? candidates.find((t) => freeSeats(t) >= unit.length);
      for (const key of unit) {
        const table = whole ?? candidates.find((t) => freeSeats(t) > 0);
        const seat = table?.seats.find((s) => !s.guestKey);
        if (!seat) continue;
        seat.guestKey = key;
        seated.add(key);
      }
    }
  }

  const byAssign = (value: SeatingGuestAssign) =>
    flat.filter((g) => (draft.assignments[g.key] ?? null) === value).map((g) => g.key);

  // Наречені — в центр президіуму, решта президіуму довкола.
  const pres = next.find((t) => t.kind === "presidium");
  if (pres && !only) {
    const centre = presidiumCentreSeats(pres);
    for (const key of COUPLE_KEYS) {
      const seat = centre.shift();
      if (seat) seat.guestKey = key;
    }
  }

  // Нові гості (only): сідає сам лише дитина за дитячий стіл. Дорослих не
  // розсаджуємо — інакше пару розкидає по різних столах; їх садить пара сама.
  if (only) {
    fill(
      "kids",
      flat
        .filter((g) => {
          const assign = draft.assignments[g.key] ?? null;
          return (
            assign === "kids" ||
            (assign === null && childGoesToKidsTable(g.isChild, g.childNeed))
          );
        })
        .map((g) => g.key),
    );
    // Дитина за дорослим столом (з батьками / дитяче крісло, або дитячого столу
    // немає) сідає на вільне місце поруч із дорослим зі свого ланцюжка.
    // Поруч зайнято — не сідає.
    const hasKidsTable = next.some((t) => t.kind === "kids");
    const detached = new Set(draft.detachedKeys ?? []);
    for (const child of flat) {
      if (!child.isChild || !only.has(child.key) || seated.has(child.key)) continue;
      if (detached.has(child.key)) continue;
      const assign = draft.assignments[child.key] ?? null;
      if (assign === "kids" && hasKidsTable) continue;
      const adults = flat.filter(
        (g) =>
          !g.isChild &&
          g.key !== child.key &&
          g.clusterKey === child.clusterKey &&
          !detached.has(g.key),
      );
      for (const adult of adults) {
        const table = next.find(
          (t) => t.kind !== "kids" && t.seats.some((s) => s.guestKey === adult.key),
        );
        if (!table) continue;
        const from = table.seats.findIndex((s) => s.guestKey === adult.key);
        const seat = table.seats
          .map((s, i) => ({ s, d: seatDistance(table, from, i) }))
          .filter(({ s, d }) => !s.guestKey && d <= 1)
          .sort((a, b) => a.d - b.d)[0]?.s;
        if (!seat) continue;
        seat.guestKey = child.key;
        seated.add(child.key);
        break;
      }
    }
    return next;
  }

  fill("presidium", byAssign("presidium"));
  fill("kids", byAssign("kids"));

  for (const group of draft.groups) {
    fill("any", byAssign(group.id));
  }

  fill(
    "any",
    flat.filter((g) => !seated.has(g.key)).map((g) => g.key),
  );

  return next;
}

/** Таблиці з API: `kind` там рядок, план зберігає лише свої види столів. */
export function storedPlanTables(plan: SeatingPlanPayload): PlanTable[] {
  return plan.tables as PlanTable[];
}

/**
 * Перше відкриття плану. Збережений план — наречені за президіум, нові гості
 * (не в knownKeys) сідають за правилами `autoSeat(only)`. Немає плану — збираємо
 * столи з чернетки й розсаджуємо всіх.
 */
export function hydratePlan(
  plan: SeatingPlanPayload | null | undefined,
  flat: PlanFlatGuest[],
  seatable: PlanFlatGuest[],
  draft: { tables: SeatingTablesDraft; guests: SeatingGuestsDraft },
): { tables: PlanTable[]; known: Set<string> } {
  if (plan?.tables?.length) {
    const stored = seatCoupleAtPresidium(storedPlanTables(plan));
    // Старі плани без knownKeys: відомі = ті, хто вже сидить.
    const known = new Set<string>(
      plan.knownKeys ??
        stored.flatMap((t) => t.seats.flatMap((s) => (s.guestKey ? [s.guestKey] : []))),
    );
    const fresh = new Set(flat.filter((g) => !known.has(g.key)).map((g) => g.key));
    for (const k of fresh) known.add(k);
    return {
      tables: fresh.size ? autoSeat(stored, seatable, draft.guests, fresh) : stored,
      known,
    };
  }
  return {
    tables: autoSeat(buildTables(draft.tables), seatable, draft.guests),
    known: new Set(flat.map((g) => g.key)),
  };
}

/** Нові гості (яких ще не було в плані): автоматично сідають лише діти. `known` поповнюється. */
export function seatNewGuests(
  tables: PlanTable[],
  flat: PlanFlatGuest[],
  seatable: PlanFlatGuest[],
  guestsDraft: SeatingGuestsDraft,
  known: Set<string>,
): PlanTable[] {
  const fresh = new Set(flat.filter((g) => !known.has(g.key)).map((g) => g.key));
  if (!fresh.size) return tables;
  for (const k of fresh) known.add(k);
  return autoSeat(tables, seatable, guestsDraft, fresh);
}

/** Прибирає з місць видалених гостей і дітей у дитячому кріслі (тих, кого нема в `seatable`). */
export function dropMissingGuests(tables: PlanTable[], seatable: PlanFlatGuest[]): PlanTable[] {
  const present = new Set(seatable.map((g) => g.key));
  const stale = tables.some((t) => t.seats.some((s) => s.guestKey && !present.has(s.guestKey)));
  if (!stale) return tables;
  return tables.map((t) => ({
    ...t,
    seats: t.seats.map((s) =>
      s.guestKey && !present.has(s.guestKey) ? { ...s, guestKey: null } : s,
    ),
  }));
}

/** Тіло збереження плану: видалені гості з knownKeys прибираються — інакше масив лише росте. */
export function planPayload(
  tables: PlanTable[],
  known: Set<string>,
  flat: PlanFlatGuest[],
): SeatingPlanPayload {
  const present = new Set(flat.map((g) => g.key));
  for (const k of known) if (!present.has(k)) known.delete(k);
  return { tables, knownKeys: [...known], savedAt: Date.now() };
}

export type SeatAt = { tableId: string; seatId: string };

/** Де сидить кожен гість; дитина в кріслі «сидить» там, де її дорослий. */
export function guestSeats(
  tables: PlanTable[],
  chairHost: Map<string, string>,
): Map<string, SeatAt> {
  const m = new Map<string, SeatAt>();
  for (const table of tables) {
    for (const seat of table.seats) {
      if (seat.guestKey) m.set(seat.guestKey, { tableId: table.id, seatId: seat.id });
    }
  }
  for (const [kid, host] of chairHost) {
    const at = m.get(host);
    if (at) m.set(kid, at);
  }
  return m;
}

export type PlanSeatFilter = "all" | "seated" | "unseated";
export type PlanSideFilter = "all" | "BRIDE" | "GROOM" | "BOTH";
export type PlanFilters = {
  seat: PlanSeatFilter;
  /** "all", "presidium", "kids" або id групи. */
  group: string;
  side: PlanSideFilter;
  /** "all" або id столу. */
  table: string;
};

export const NO_PLAN_FILTERS: PlanFilters = { seat: "all", group: "all", side: "all", table: "all" };

/** Список гостей плану за пошуком і фільтрами; від’єднані — у кінці свого ланцюжка. */
export function filterPlanGuests(
  flat: PlanFlatGuest[],
  query: string,
  filters: PlanFilters,
  seatOf: Map<string, SeatAt>,
  assignments: SeatingGuestsDraft["assignments"],
  detachedKeys: Set<string>,
): PlanFlatGuest[] {
  const q = query.trim().toLowerCase();
  const shown = flat.filter((g) => {
    if (q && !g.name.toLowerCase().includes(q)) return false;
    const seated = seatOf.has(g.key);
    if (filters.seat === "seated" && !seated) return false;
    if (filters.seat === "unseated" && seated) return false;
    const assign = assignments[g.key] ?? null;
    if (filters.group !== "all" && assign !== filters.group) return false;
    if (filters.side !== "all" && g.side !== filters.side) return false;
    if (filters.table !== "all" && seatOf.get(g.key)?.tableId !== filters.table) return false;
    return true;
  });
  // Відʼєднаний — у кінець свого ланцюжка, щоб смуга решти (діти з мамою) не рвалась.
  return orderDetachedLast(shown, detachedKeys, (g) => g.clusterKey);
}

export type PlanFilterCounts = {
  seat: Record<PlanSeatFilter, number>;
  side: Record<PlanSideFilter, number>;
  group: Record<string, number>;
  table: Record<string, number>;
};

/** Лічильники шторки фільтрів. */
export function planFilterCounts(
  flat: PlanFlatGuest[],
  seatOf: Map<string, SeatAt>,
  assignments: SeatingGuestsDraft["assignments"],
  namedGroups: SeatingGuestGroup[],
  tables: PlanTable[],
  tablesDraft: Pick<SeatingTablesDraft, "hasPresidium" | "hasKidsTable">,
): PlanFilterCounts {
  const seat = { all: 0, seated: 0, unseated: 0 };
  const side = { all: 0, BRIDE: 0, GROOM: 0, BOTH: 0 };
  const group: Record<string, number> = { all: 0 };
  for (const g of namedGroups) group[g.id] = 0;
  if (tablesDraft.hasPresidium) group.presidium = 0;
  if (tablesDraft.hasKidsTable) group.kids = 0;
  const table: Record<string, number> = { all: 0 };
  for (const t of tables) table[t.id] = 0;

  for (const g of flat) {
    const seated = seatOf.has(g.key);
    seat.all += 1;
    if (seated) seat.seated += 1;
    else seat.unseated += 1;

    side.all += 1;
    if (g.side === "BRIDE") side.BRIDE += 1;
    else if (g.side === "GROOM") side.GROOM += 1;
    else if (g.side === "BOTH") side.BOTH += 1;

    const assign = assignments[g.key] ?? null;
    group.all += 1;
    if (typeof assign === "string" && assign in group) {
      group[assign] = (group[assign] ?? 0) + 1;
    }

    table.all += 1;
    const info = seatOf.get(g.key);
    if (info && info.tableId in table) {
      table[info.tableId] = (table[info.tableId] ?? 0) + 1;
    }
  }
  return { seat, side, group, table };
}

export function seatPosition(
  kind: PlanTable["kind"],
  index: number,
  total: number,
  shape?: "round" | "long",
): { left: string; top: string } {
  if (kind === "t-shape" || kind === "p-shape") {
    return shapedSeatPosition(kind, index, total);
  }

  if (isRoundTable({ kind, shape })) {
    const angle = (Math.PI * 2 * index) / Math.max(total, 1) - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return {
      left: `calc(50% + ${cos} * (50% + ${SEAT_GAP}px))`,
      top: `calc(50% + ${sin} * (50% + ${SEAT_GAP}px))`,
    };
  }

  if (kind === "presidium") {
    const t = total <= 1 ? 0.5 : index / (total - 1);
    return { left: `${10 + t * 80}%`, top: `-${SEAT_GAP}px` };
  }

  const half = Math.ceil(total / 2);
  if (index < half) {
    const t = half <= 1 ? 0.5 : index / (half - 1);
    return { left: `${10 + t * 80}%`, top: `-${SEAT_GAP}px` };
  }
  const j = index - half;
  const bottom = Math.max(total - half, 1);
  const t = bottom <= 1 ? 0.5 : j / (bottom - 1);
  return { left: `${10 + t * 80}%`, top: `calc(100% + ${SEAT_GAP}px)` };
}

/**
 * Те саме, що `seatPosition`, але в пікселях від лівого верхнього кута тіла столу
 * (до повороту) — для полотна без CSS (Skia в апці).
 */
export function seatOffset(table: PlanTable, index: number): { x: number; y: number } {
  const { w, h } = tableBodySize(table);
  const total = table.seats.length;
  if (table.kind === "t-shape" || table.kind === "p-shape") {
    const pos = shapedSeatPosition(table.kind, index, total);
    return { x: (Number.parseFloat(pos.left) / 100) * w, y: (Number.parseFloat(pos.top) / 100) * h };
  }
  if (isRoundTable(table)) {
    const angle = (Math.PI * 2 * index) / Math.max(total, 1) - Math.PI / 2;
    return {
      x: w / 2 + Math.cos(angle) * (w / 2 + SEAT_GAP),
      y: h / 2 + Math.sin(angle) * (h / 2 + SEAT_GAP),
    };
  }
  const along = (count: number, i: number) => (count <= 1 ? 0.5 : i / (count - 1));
  if (table.kind === "presidium") {
    return { x: ((10 + along(total, index) * 80) / 100) * w, y: -SEAT_GAP };
  }
  const half = Math.ceil(total / 2);
  if (index < half) {
    return { x: ((10 + along(half, index) * 80) / 100) * w, y: -SEAT_GAP };
  }
  const bottom = Math.max(total - half, 1);
  return { x: ((10 + along(bottom, index - half) * 80) / 100) * w, y: h + SEAT_GAP };
}

export type SeatNamePlacement = {
  side: "top" | "bottom" | "left" | "right";
  /** Сусідні імена в ряду — через одне далі від місця, щоб не налазили. */
  alt: boolean;
  /** Бічні імена круглих столів: до двох рядків. */
  wrap: boolean;
};

/** Де ім’я відносно місця: зовнішній бік столу; ряди — через одне зі зсувом. */
export function seatNamePlacement(table: PlanTable, index: number): SeatNamePlacement {
  if (isRoundTable(table)) {
    const total = table.seats.length;
    const angle =
      (Math.PI * 2 * index) / Math.max(total, 1) -
      Math.PI / 2 +
      ((table.rotation ?? 0) * Math.PI) / 180;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    if (Math.abs(x) > 0.5) return { side: x > 0 ? "right" : "left", alt: false, wrap: true };
    return { side: y < 0 ? "top" : "bottom", alt: false, wrap: false };
  }
  return { side: seatNameIsTop(table, index) ? "top" : "bottom", alt: index % 2 === 1, wrap: false };
}

/** Ряд від 45° до 135° вважаємо вертикальним: імена — збоку, як в апці. */
const VERTICAL_ROW_FROM = 45;

/**
 * Де ім’я на карті. Довгий стіл, повернутий вертикально, — імена збоку назовні:
 * над / під місцем у стовпчику вони налазили б на сусідів.
 */
export function seatNamePlacementOnMap(table: PlanTable, index: number): SeatNamePlacement {
  if (!isRoundTable(table)) {
    const rot = (((table.rotation ?? 0) % 180) + 180) % 180;
    if (rot > VERTICAL_ROW_FROM && rot < 180 - VERTICAL_ROW_FROM) {
      const { w, h } = tableBodySize(table);
      const at = seatOffset(table, index);
      const rad = ((table.rotation ?? 0) * Math.PI) / 180;
      const dx = (at.x - w / 2) * Math.cos(rad) - (at.y - h / 2) * Math.sin(rad);
      return { side: dx > 0 ? "right" : "left", alt: false, wrap: true };
    }
  }
  return seatNamePlacement(table, index);
}

/** Seat name class: outer side of the table; linear rows stagger every other name. */
export function seatNameClass(table: PlanTable, index: number, onMap = false): string {
  const p = onMap ? seatNamePlacementOnMap(table, index) : seatNamePlacement(table, index);
  if (p.side === "left" || p.side === "right") return ` is-${p.side} is-wrap`;
  return `${p.side === "top" ? " is-top" : ""}${p.alt ? " is-alt" : ""}`;
}

/**
 * Скільки px є для імені збоку від місця за круглим столом, щоб не налазити
 * на сусідній стіл. Ключ — `${table.id}:${seat.id}`; лише для бічних імен.
 * Простір до круглого сусіда ділимо навпіл — його імена теж ростуть назустріч.
 */
export function sideNameRoom(tables: PlanTable[]): Map<string, number> {
  const room = new Map<string, number>();
  const geo = tables.map((t) => {
    const { w, h } = tableBodySize(t);
    const round = isRoundTable(t);
    const rot = Math.abs(t.rotation ?? 0) % 180;
    const rad = (rot * Math.PI) / 180;
    const bw = round ? w : Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
    const bh = round ? h : Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    return {
      t,
      round,
      cx: t.x + w / 2,
      cy: t.y + h / 2,
      ring: w / 2 + SEAT_GAP,
      bw,
      bh,
    };
  });
  const halfText = 11; // до двох рядків по 9px
  for (const g of geo) {
    if (!g.round) continue;
    const n = g.t.seats.length;
    g.t.seats.forEach((seat, i) => {
      const angle =
        (Math.PI * 2 * i) / Math.max(n, 1) - Math.PI / 2 + ((g.t.rotation ?? 0) * Math.PI) / 180;
      const cos = Math.cos(angle);
      if (Math.abs(cos) <= 0.5) return;
      const dir = cos > 0 ? 1 : -1;
      const sx = g.cx + cos * g.ring;
      const sy = g.cy + Math.sin(angle) * g.ring;
      const edge = sx + dir * SEAT_RADIUS;
      const start = edge + dir * 4;
      let best = SIDE_NAME_MAX;
      for (const o of geo) {
        if (o === g) continue;
        let near: number | null = null;
        if (o.round) {
          const r = o.ring + SEAT_RADIUS;
          const dy = Math.max(0, Math.abs(sy - o.cy) - halfText);
          if (dy >= r) continue;
          const half = Math.sqrt(r * r - dy * dy);
          near = dir > 0 ? o.cx - half : o.cx + half;
          if ((near - edge) * dir <= 0) continue;
          near = (edge + near) / 2;
        } else {
          const top = o.cy - o.bh / 2 - SEAT_BLEED - 14;
          const bottom = o.cy + o.bh / 2 + SEAT_BLEED + 14;
          if (sy + halfText <= top || sy - halfText >= bottom) continue;
          near = dir > 0 ? o.cx - o.bw / 2 - SEAT_BLEED : o.cx + o.bw / 2 + SEAT_BLEED;
          if ((near - edge) * dir <= 0) continue;
          near -= dir * 4;
        }
        best = Math.min(best, (near - start) * dir);
      }
      if (best < SIDE_NAME_MAX) room.set(`${g.t.id}:${seat.id}`, Math.floor(best));
    });
  }
  return room;
}

export function seatNameIsTop(table: PlanTable, index: number): boolean {
  const total = table.seats.length;
  let top: boolean;
  if (table.kind === "presidium") top = true;
  else if (table.kind === "t-shape" || table.kind === "p-shape") {
    top = index < Math.min(Math.ceil(total / 2), 8);
  } else top = index < Math.ceil(total / 2);
  const rot = (((table.rotation ?? 0) % 360) + 360) % 360;
  return rot > 90 && rot < 270 ? !top : top;
}

/** Форма значка в списку столів (мобільний таб «Столи»). */
export function tableListShape(table: PlanTable): "round" | "long" | null {
  if (table.kind === "presidium") return null;
  return isRoundTable(table) ? "round" : "long";
}

// ───────── Посадка гостя (тап, перетягування, «Посадити»)

export type ChainContext = {
  flat: PlanFlatGuest[];
  guestMap: Map<string, PlanFlatGuest>;
  tables: PlanTable[];
  seatOf: Map<string, SeatAt>;
  detachedKeys: Set<string>;
  chairHost: Map<string, string>;
};

/** Ланцюжок, який пересідає разом із гостем (партнер, родина; діти — лише за дорослим столом). */
export function chainMates(key: string, ctx: ChainContext): string[] {
  const guest = ctx.guestMap.get(key);
  if (!guest || guest.isChild || ctx.detachedKeys.has(key)) return [];
  const kidsTableIds = new Set(ctx.tables.filter((t) => t.kind === "kids").map((t) => t.id));
  return ctx.flat
    .filter((m) => {
      if (m.key === key || m.clusterKey !== guest.clusterKey) return false;
      if (ctx.detachedKeys.has(m.key) || ctx.chairHost.has(m.key)) return false;
      if (!m.isChild) return true;
      const at = ctx.seatOf.get(m.key);
      if (at) return !kidsTableIds.has(at.tableId);
      return !childGoesToKidsTable(m.isChild, m.childNeed);
    })
    .map((m) => m.key);
}

/** Конфлікт: ланцюжок не вміщається за стіл. */
export type SeatConflict = {
  tableId: string;
  seatId: string;
  guestKey: string;
  /** Ланцюжок, який мав би сісти разом (партнер, діти). */
  mateKeys: string[];
  /** Місць для гостя й ланцюжка за столом (разом із цим місцем). */
  available: number;
};

/**
 * «Садимо всіх, але пересаджуємо когось іншого»: гості цього стола (зі своїми
 * ланцюжками), яких можна звільнити, щоб усі вмістилися.
 */
export function conflictSwapUnits(
  conflict: SeatConflict,
  tables: PlanTable[],
  matesOf: (key: string) => string[],
): string[][] {
  const table = tables.find((t) => t.id === conflict.tableId);
  if (!table) return [];
  const deficit = 1 + conflict.mateKeys.length - conflict.available;
  const busy = new Set([conflict.guestKey, ...conflict.mateKeys]);
  const targetKey = table.seats.find((s) => s.id === conflict.seatId)?.guestKey;
  if (targetKey) busy.add(targetKey);
  const here = new Set(table.seats.map((s) => s.guestKey));
  const seen = new Set<string>();
  const units: string[][] = [];
  for (const seat of table.seats) {
    const k = seat.guestKey;
    if (!k || seen.has(k) || busy.has(k)) continue;
    const keys = [k, ...matesOf(k).filter((m) => here.has(m) && !busy.has(m) && !seen.has(m))];
    keys.forEach((x) => seen.add(x));
    units.push(keys);
  }
  return units.filter((u) => u.length >= deficit);
}

/** Звільняємо `unit` і садимо гостя з ланцюжком (скільки влізе). */
export function placeFreeingUnit(
  tables: PlanTable[],
  conflict: SeatConflict,
  unit: string[],
): PlaceOutcome<PlanTable> {
  const out = new Set(unit);
  const cleared = tables.map((t) => ({
    ...t,
    seats: t.seats.map((s) => (s.guestKey && out.has(s.guestKey) ? { ...s, guestKey: null } : s)),
  }));
  return placeGuest(cleared, conflict.tableId, conflict.seatId, conflict.guestKey, conflict.mateKeys, {
    allowSplit: true,
  });
}

export function seatsWord(n: number) {
  const d10 = n % 10;
  const d100 = n % 100;
  if (d10 === 1 && d100 !== 11) return "місце";
  if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return "місця";
  return "місць";
}

/**
 * «Посадити»: лише гості без місця. Пошук свій; з фільтрів списку діють тільки
 * група й сторона — «Посадка» і «Стіл» тут завжди дали б порожньо.
 */
export function pickableGuests(
  flat: PlanFlatGuest[],
  query: string,
  filters: Pick<PlanFilters, "group" | "side">,
  seatOf: Map<string, SeatAt>,
  chairHost: Map<string, string>,
  assignments: SeatingGuestsDraft["assignments"],
  detachedKeys: Set<string>,
): PlanFlatGuest[] {
  const q = query.trim().toLowerCase();
  const shown = flat.filter((g) => {
    if (seatOf.has(g.key) || chairHost.has(g.key)) return false;
    if (q && !g.name.toLowerCase().includes(q)) return false;
    const assign = assignments[g.key] ?? null;
    if (filters.group !== "all" && assign !== filters.group) return false;
    if (filters.side !== "all" && g.side !== filters.side) return false;
    return true;
  });
  return orderDetachedLast(shown, detachedKeys, (g) => g.clusterKey);
}

/** Стіл на нове місце (зі снапом до сітки); той самий масив, якщо нічого не змінилось. */
export function moveTable(tables: PlanTable[], id: string, x: number, y: number): PlanTable[] {
  const nx = snap(x);
  const ny = snap(y);
  return tables.some((t) => t.id === id && (t.x !== nx || t.y !== ny))
    ? tables.map((t) => (t.id === id ? { ...t, x: nx, y: ny } : t))
    : tables;
}

/** Стіл під курсором: як moveTable, але й лівіше / вище нуля — межі вирівнює keepPlanInBounds. */
export function moveTableFree(tables: PlanTable[], id: string, x: number, y: number): PlanTable[] {
  const nx = Math.round(x / GRID) * GRID;
  const ny = Math.round(y / GRID) * GRID;
  return tables.some((t) => t.id === id && (t.x !== nx || t.y !== ny))
    ? tables.map((t) => (t.id === id ? { ...t, x: nx, y: ny } : t))
    : tables;
}

/**
 * Стіл відтягли за лівий / верхній край або поставили впритул — крісла й імена
 * обрізаються. Зсуваємо всі столи разом, щоб від найлівішого (найвищого) крісла
 * до краю було CANVAS_PAD. Той самий масив, якщо зсув не потрібен. Як в апці.
 */
export function keepPlanInBounds(tables: PlanTable[]): PlanTable[] {
  let minX = Infinity;
  let minY = Infinity;
  for (const table of tables) {
    const { w, h } = tableBodySize(table);
    const rad = ((Math.abs(table.rotation ?? 0) % 180) * Math.PI) / 180;
    const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
    const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    minX = Math.min(minX, table.x + w / 2 - bw / 2 - SEAT_BLEED);
    minY = Math.min(minY, table.y + h / 2 - bh / 2 - SEAT_BLEED);
  }
  const dx = minX < CANVAS_PAD / 2 ? snap(CANVAS_PAD - minX) : 0;
  const dy = minY < CANVAS_PAD / 2 ? snap(CANVAS_PAD - minY) : 0;
  if (dx === 0 && dy === 0) return tables;
  return tables.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy }));
}

// ───────── Дії зі столами й гостями (модалки й поповери)

export const TABLE_KIND_OPTIONS = [
  ["round", "Круглий"],
  ["long", "Довгий"],
  ["presidium", "Президіум"],
  ["kids", "Дитячий"],
  ["t-shape", "Т-форма"],
  ["p-shape", "П-форма"],
] as const satisfies ReadonlyArray<readonly [SeatTableKind, string]>;

export const ADD_TABLE_TITLE: Record<SeatTableKind, string> = {
  long: "Додати довгий стіл",
  round: "Додати круглий стіл",
  presidium: "Додати президіум",
  kids: "Додати дитячий стіл",
  "t-shape": "Додати Т-форму",
  "p-shape": "Додати П-форму",
};

/** Ціле число ≥ 1 з поля вводу, інакше null. */
export function parsePositiveInt(raw: string): number | null {
  const n = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(n) || n < 1) return null;
  return n;
}

/** «Додати стіл»: нові столи з номерами далі за наявні, під планом. */
export function addPlanTables(
  tables: PlanTable[],
  kind: SeatTableKind,
  tableCount: number,
  seatsPerTable: number,
): PlanTable[] {
  const labeledKinds = new Set<SeatTableKind>(["round", "long", "t-shape", "p-shape"]);
  let numbered = tables.filter((t) => labeledKinds.has(t.kind)).length;
  const next = [...tables];
  const usedLabels = new Set(tables.map((t) => t.label));
  // Нові столи — рядком під усім планом, щоб не лягти поверх наявних.
  const below = tables.length ? canvasContentSize(tables).height - CANVAS_PAD + NEW_TABLE_GAP : CANVAS_PAD;
  let left = CANVAS_PAD + SEAT_BLEED;
  for (let i = 0; i < tableCount; i += 1) {
    numbered += 1;
    while (labeledKinds.has(kind) && usedLabels.has(defaultTableLabel(kind, numbered))) numbered += 1;
    const label = defaultTableLabel(kind, numbered);
    usedLabels.add(label);
    const table: PlanTable = {
      id: planUid(kind),
      kind,
      shape: kind === "kids" ? "round" : undefined,
      label,
      x: 0,
      y: 0,
      rotation: 0,
      seats: makeSeats(seatsPerTable),
    };
    const { w } = tableBodySize(table);
    next.push({ ...table, x: snap(left), y: snap(below + SEAT_BLEED) });
    left += w + SEAT_BLEED * 2 + NEW_TABLE_GAP;
  }
  return next;
}

/** Гість разом із ланцюжком (якщо не від’єднаний). */
function clusterKeys(key: string, flat: PlanFlatGuest[], detachedKeys: Set<string>): Set<string> {
  const self = flat.find((g) => g.key === key);
  const keys = new Set([key]);
  if (self && !detachedKeys.has(key)) {
    for (const g of flat) {
      if (!detachedKeys.has(g.key) && g.clusterKey === self.clusterKey) keys.add(g.key);
    }
  }
  return keys;
}

/**
 * «Звільнити місце» / «Залишити без місця» — гість разом із родиною (ланцюжком),
 * що сидить за тим самим столом. Діти за дитячим столом і від’єднані лишаються на місцях.
 */
export function freeGuestAtTable(
  tables: PlanTable[],
  key: string,
  flat: PlanFlatGuest[],
  detachedKeys: Set<string>,
): PlanTable[] {
  const keys = clusterKeys(key, flat, detachedKeys);
  const home = tables.find((t) => t.seats.some((s) => s.guestKey === key));
  if (!home) return tables;
  return tables.map((table) =>
    table.id !== home.id
      ? table
      : {
          ...table,
          seats: table.seats.map((s) => (s.guestKey && keys.has(s.guestKey) ? { ...s, guestKey: null } : s)),
        },
  );
}

/** «Від’єднати»: гість і його ланцюжок встають з усіх столів. */
export function freeGuestCluster(
  tables: PlanTable[],
  key: string,
  flat: PlanFlatGuest[],
  detachedKeys: Set<string>,
): PlanTable[] {
  const keys = clusterKeys(key, flat, detachedKeys);
  return tables.map((table) => ({
    ...table,
    seats: table.seats.map((s) => (s.guestKey && keys.has(s.guestKey) ? { ...s, guestKey: null } : s)),
  }));
}

export function swapSeatGuests(tables: PlanTable[], a: string, b: string): PlanTable[] {
  return tables.map((table) => ({
    ...table,
    seats: table.seats.map((s) => {
      if (s.guestKey === a) return { ...s, guestKey: b };
      if (s.guestKey === b) return { ...s, guestKey: a };
      return s;
    }),
  }));
}

/** Повний стіл: звільняємо місце `occupantKey` (він стає без місця) і садимо туди гостя. */
export function replaceAtTable(
  tables: PlanTable[],
  tableId: string,
  occupantKey: string,
  guestKey: string,
): Extract<PlaceOutcome<PlanTable>, { status: "placed" }> | null {
  const table = tables.find((t) => t.id === tableId);
  const seat = table?.seats.find((s) => s.guestKey === occupantKey);
  if (!seat) return null;
  const cleared = tables.map((t) =>
    t.id === tableId
      ? { ...t, seats: t.seats.map((s) => (s.id === seat.id ? { ...s, guestKey: null } : s)) }
      : t,
  );
  const outcome = placeGuest(cleared, tableId, seat.id, guestKey, []);
  return outcome.status === "placed" ? outcome : null;
}

/** Номер столу для заголовків («За столом 3 …»). */
export function tableNumber(table: PlanTable) {
  return table.label.replace(/^стіл\s*/i, "") || table.label;
}

/** Де сидить дитина; без вибору — за дитячий стіл (як у розсадці). */
export function childSeatLabel(need: ChildNeed | null) {
  if (need === "high_chair") return "дитяче крісло";
  if (need === "with_parents") return "дорослий стіл";
  return "дитячий стіл";
}

export type GuestPopoverInfo = {
  key: string;
  guestId: string;
  name: string;
  groupLabel: string | null;
  /** Лише для дітей: «дитячий стіл» / «дорослий стіл» / «дитяче крісло». */
  childSeatLabel?: string | null;
  tableLabel: string | null;
  rsvpStatus: RsvpStatus;
  isPlusOne: boolean;
  linkedName: string | null;
  swapCandidates: Array<{ key: string; name: string }>;
  /** Дитина в дитячому кріслі — місця не займає, пересідає з дорослим. */
  inHighChair?: boolean;
};

export function groupLabelFor(key: string, guests: SeatingGuestsDraft): string | null {
  const assign = guests.assignments[key] ?? null;
  if (assign === "presidium") return "Президіум";
  if (assign === "kids") return "Діти";
  if (typeof assign === "string") return guests.groups.find((g) => g.id === assign)?.name ?? null;
  return null;
}

/** Шапка й дії поповера гостя: група, стіл, сусіди для обміну, з ким зв’язаний. */
export function guestPopoverInfo(
  key: string,
  ctx: Omit<ChainContext, "flat"> & { guests: SeatingGuestsDraft },
): GuestPopoverInfo | null {
  const guest = ctx.guestMap.get(key);
  if (!guest) return null;
  const seatInfo = ctx.seatOf.get(key);
  const table = seatInfo ? ctx.tables.find((t) => t.id === seatInfo.tableId) : null;
  const swapCandidates: Array<{ key: string; name: string }> = [];
  const hostKey = ctx.chairHost.get(key);
  if (table && seatInfo && !hostKey) {
    const n = table.seats.length;
    const idx = table.seats.findIndex((s) => s.id === seatInfo.seatId);
    const wraps = isRoundTable(table);
    const neighborIdx = [idx - 1, idx + 1]
      .map((i) => (wraps ? (i + n) % n : i))
      .filter((i) => i >= 0 && i < n && i !== idx);
    for (const i of new Set(neighborIdx)) {
      const nKey = table.seats[i].guestKey;
      const g = nKey ? ctx.guestMap.get(nKey) : null;
      if (g && g.key !== key) swapCandidates.push({ key: g.key, name: g.name });
    }
  }

  const linked =
    guest.linkedKey && !ctx.detachedKeys.has(guest.key) && !ctx.detachedKeys.has(guest.linkedKey)
      ? ctx.guestMap.get(guest.linkedKey)
      : null;

  return {
    key,
    guestId: guest.guestId,
    name: guest.name,
    groupLabel: groupLabelFor(key, ctx.guests),
    childSeatLabel: hostKey
      ? `дитяче крісло біля ${ctx.guestMap.get(hostKey)?.name ?? "Гість"}`
      : guest.isChild
        ? childSeatLabel(guest.childNeed)
        : null,
    tableLabel: table?.label ?? null,
    inHighChair: Boolean(hostKey),
    rsvpStatus: guest.rsvpStatus,
    isPlusOne: guest.isPlusOne,
    linkedName: linked?.name ?? null,
    swapCandidates,
  };
}

/** Кого від’єднуємо: супутника (+1) — його самого, інакше того, з ким він зв’язаний. */
export function detachTarget(guest: PlanFlatGuest): string | null {
  if (!guest.linkedKey) return null;
  return guest.isPlusOne ? guest.key : guest.linkedKey;
}
