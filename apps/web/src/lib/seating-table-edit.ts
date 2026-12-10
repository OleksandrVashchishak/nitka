// Картка столу (seating-table-modal.tsx): правки чернетки столу і геометрія прев’ю.
// Без React і DOM — її бере й мобілка.
import { shapedSeatPosition, type SeatTableKind } from "@/lib/seat-layout";
import { isRoundTable, planUid, type PlanTable } from "@/lib/seating-plan";

export type SeatTableDraft = Pick<PlanTable, "id" | "kind" | "shape" | "label" | "seats"> & { rotation: number };

export const TABLE_ROTATIONS = [30, 60, 90, 180] as const;

export function tableDraftOf(table: PlanTable): SeatTableDraft {
  return {
    id: table.id,
    kind: table.kind,
    shape: table.shape,
    label: table.label,
    rotation: table.rotation ?? 0,
    seats: table.seats,
  };
}

export function isShapedKind(kind: SeatTableKind) {
  return kind === "t-shape" || kind === "p-shape";
}

export function canToggleShape(kind: SeatTableKind) {
  return kind === "round" || kind === "long" || kind === "kids";
}

/** Круглий ↔ довгий (дитячий стіл міняє лише вигляд). */
export function toggleDraftShape(draft: SeatTableDraft): SeatTableDraft {
  if (draft.kind === "round") return { ...draft, kind: "long" };
  if (draft.kind === "long") return { ...draft, kind: "round" };
  if (draft.kind === "kids") return { ...draft, shape: draft.shape === "long" ? "round" : "long" };
  return draft;
}

export function addDraftSeat(draft: SeatTableDraft): SeatTableDraft {
  const seat = { id: planUid("seat"), guestKey: null };
  const n = draft.seats.length;
  // Нове крісло — туди, де ніхто з гостей не перескочить в інший ряд довгого стола.
  for (let at = n; at >= 0; at--) {
    const seats = [...draft.seats.slice(0, at), seat, ...draft.seats.slice(at)];
    if (rowsKept(draft, seats, (i) => (i < at ? i : i + 1))) return { ...draft, seats };
  }
  return { ...draft, seats: [...draft.seats, seat] };
}

/** Забираємо порожнє крісло — останнє з тих, після яких гості лишаються у своїх рядах. */
export function removeDraftSeat(draft: SeatTableDraft): SeatTableDraft {
  let fallback = -1;
  for (let i = draft.seats.length - 1; i >= 0; i--) {
    if (draft.seats[i].guestKey) continue;
    if (fallback < 0) fallback = i;
    const seats = draft.seats.filter((_, j) => j !== i);
    if (rowsKept(draft, seats, (j) => (j < i ? j : j - 1))) return { ...draft, seats };
  }
  if (fallback < 0) return draft;
  return { ...draft, seats: draft.seats.filter((_, i) => i !== fallback) };
}

/** Кожен гість після зміни крісел — у тому самому ряду (верх / низ) свого стола. */
function rowsKept(draft: SeatTableDraft, next: SeatTableDraft["seats"], moved: (i: number) => number) {
  if (isRoundTable(draft)) return true;
  const before = draft.seats.length;
  return draft.seats.every((s, i) => {
    if (!s.guestKey) return true;
    return (
      previewNameSide(draft.kind, i, before, draft.shape) ===
      previewNameSide(draft.kind, moved(i), next.length, draft.shape)
    );
  });
}

export function clearDraftSeats(draft: SeatTableDraft): SeatTableDraft {
  return { ...draft, seats: draft.seats.map((s) => ({ ...s, guestKey: null })) };
}

export function rotateDraft(draft: SeatTableDraft, deg: number): SeatTableDraft {
  return { ...draft, rotation: (((draft.rotation + deg) % 360) + 360) % 360 };
}

/**
 * Гостя посадили / пересадили ззовні («Посадити» поверх картки) — переносимо в чернетку
 * лише змінені місця, решту правок не чіпаємо. Той самий об’єкт, якщо змін немає.
 */
type SeatsOf = Pick<PlanTable, "id" | "seats">;

export function mergeSeatChanges(draft: SeatTableDraft, prev: SeatsOf, next: SeatsOf): SeatTableDraft {
  if (prev === next || prev.id !== next.id) return draft;
  const before = new Map(prev.seats.map((s) => [s.id, s.guestKey]));
  const changed = new Map<string, string | null>();
  for (const s of next.seats) {
    if (!before.has(s.id) || before.get(s.id) !== s.guestKey) changed.set(s.id, s.guestKey);
  }
  if (changed.size === 0) return draft;
  const incoming = new Set([...changed.values()].filter((k): k is string => Boolean(k)));
  return {
    ...draft,
    seats: draft.seats.map((s) => {
      if (changed.has(s.id)) return { ...s, guestKey: changed.get(s.id) ?? null };
      if (s.guestKey && incoming.has(s.guestKey)) return { ...s, guestKey: null };
      return s;
    }),
  };
}

/** Збережена чернетка → стіл плану (позиція лишається). */
export function applyTableDraft(tables: PlanTable[], next: SeatTableDraft): PlanTable[] {
  return tables.map((t) =>
    t.id === next.id
      ? { ...t, kind: next.kind, shape: next.shape, label: next.label, rotation: next.rotation, seats: next.seats }
      : t,
  );
}

// ───────── Прев’ю столу (сцена з місцями у відсотках)

/** Місце на сцені прев’ю: left/top у відсотках від сцени. */
export function previewSeatPosition(
  kind: SeatTableKind,
  index: number,
  total: number,
  shape?: "round" | "long",
): { left: number; top: number } {
  if (kind === "t-shape" || kind === "p-shape") {
    const pos = shapedSeatPosition(kind, index, total);
    return { left: Number.parseFloat(pos.left), top: Number.parseFloat(pos.top) };
  }

  if (isRoundTable({ kind, shape })) {
    const angle = (Math.PI * 2 * index) / Math.max(total, 1) - Math.PI / 2;
    const r = kind === "kids" ? 42 : 48;
    return { left: 50 + Math.cos(angle) * r, top: 50 + Math.sin(angle) * r };
  }

  if (kind === "presidium") {
    const t = total <= 1 ? 0.5 : index / (total - 1);
    return { left: 12 + t * 76, top: 0 };
  }

  const half = Math.ceil(total / 2);
  if (index < half) {
    const t = half <= 1 ? 0.5 : index / (half - 1);
    return { left: 10 + t * 80, top: 0 };
  }
  const j = index - half;
  const bottom = Math.max(total - half, 1);
  const t = bottom <= 1 ? 0.5 : j / (bottom - 1);
  return { left: 10 + t * 80, top: 100 };
}

export type PreviewNameSide = "top" | "bottom" | "radial";

export function previewNameSide(
  kind: SeatTableKind,
  index: number,
  total: number,
  shape?: "round" | "long",
): PreviewNameSide {
  if (isRoundTable({ kind, shape })) return "radial";
  if (kind === "presidium") return "top";
  const half = Math.ceil(total / 2);
  if (kind === "t-shape" || kind === "p-shape") return index < Math.min(half, 8) ? "top" : "bottom";
  return index < half ? "top" : "bottom";
}

/** Куди від круглого столу дивиться місце (з поворотом) — з того боку ім’я. */
export function previewRadialDir(index: number, total: number, rotation: number): "left" | "right" | "top" | "bottom" {
  const angle = (Math.PI * 2 * index) / Math.max(total, 1) - Math.PI / 2 + (rotation * Math.PI) / 180;
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  if (Math.abs(x) > 0.5) return x > 0 ? "right" : "left";
  return y < 0 ? "top" : "bottom";
}

/** Т- і П-форма з багатьма місцями — крісла дрібнішають. */
export function previewSeatScale(kind: SeatTableKind, seatCount: number) {
  if (!isShapedKind(kind)) return 1;
  const free = 12;
  return seatCount <= free ? 1 : Math.max(0.5, Math.pow(free / seatCount, 0.65));
}

const SEAT_PITCH = 36;

/**
 * Розмір сцени: стіл росте під кількість місць (щоб крісла не злипались),
 * `fit` — у скільки разів зменшити сцену під доступну ширину.
 */
export function previewStage(draft: Pick<SeatTableDraft, "kind" | "shape" | "seats">, availW: number) {
  const round = isRoundTable(draft);
  const shaped = isShapedKind(draft.kind);
  const seatCount = draft.seats.length;
  const baseW = round ? 220 : shaped ? 240 : 280;
  const baseH = round ? 220 : shaped ? 180 : 160;
  const needW = shaped
    ? baseW
    : round
      ? Math.ceil((seatCount * SEAT_PITCH) / (Math.PI * 0.96))
      : Math.ceil((Math.ceil(seatCount / 2) * SEAT_PITCH) / 0.8);
  const width = Math.max(baseW, needW);
  const height = round ? width : baseH;
  const fit = availW > 0 ? Math.min(1, availW / Math.max(width, height)) : 1;
  return { width, height, grown: width > baseW, fit };
}
