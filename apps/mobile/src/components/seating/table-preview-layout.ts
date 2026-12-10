// Розкладка прев’ю столу в картці: імена в два ряди, коли крісла стоять тісно,
// точки крісел на екрані (для перетягування гостя), зум і зсув прев’ю пальцями.
import {
  previewNameSide,
  previewSeatPosition,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";

export const PREVIEW_MIN_ZOOM = 1;
export const PREVIEW_MAX_ZOOM = 4;

/** Ряд імені: 0 — біля крісла, 1 — далі від нього (через одне крісло). */
export type NameSlot = { row: 0 | 1; width: number };

const NAME_SPACING = 4;

/**
 * Імена над і під довгим столом: коли сусідні крісла ближчі за ширину імені,
 * імена чергуються у два ряди (як у макеті), а ширина імені — до наступного в тому ж ряду.
 * Для круглого столу й повернутого на 30/60/90° ряди не потрібні.
 */
export function nameSlots(
  draft: Pick<SeatTableDraft, "kind" | "shape" | "seats" | "rotation">,
  stageW: number,
  nameW: number,
): NameSlot[] {
  const total = draft.seats.length;
  const slots: NameSlot[] = draft.seats.map(() => ({ row: 0, width: nameW }));
  if (draft.rotation % 180 !== 0) return slots;

  for (const side of ["top", "bottom"] as const) {
    const xs = draft.seats
      .map((_, index) => ({ index, x: (previewSeatPosition(draft.kind, index, total, draft.shape).left / 100) * stageW }))
      .filter(({ index }) => previewNameSide(draft.kind, index, total, draft.shape) === side)
      .sort((a, b) => a.x - b.x);
    if (xs.length < 2) continue;
    const gap = Math.min(...xs.slice(1).map((p, i) => p.x - (xs[i]?.x ?? 0)));
    if (gap >= nameW) continue;
    const width = Math.min(nameW, gap * 2 - NAME_SPACING);
    xs.forEach(({ index }, order) => {
      slots[index] = { row: order % 2 === 0 ? 0 : 1, width };
    });
  }
  return slots;
}

/** Чи є хоч одне ім’я в дальньому ряду — тоді прев’ю потрібен запас по висоті. */
export function hasSecondRow(slots: NameSlot[]) {
  return slots.some((s) => s.row === 1);
}

/** Пересадити гостя з одного крісла на інше; зайняте — гості міняються місцями. */
export function swapDraftSeats(draft: SeatTableDraft, fromId: string, toId: string): SeatTableDraft {
  if (fromId === toId) return draft;
  const from = draft.seats.find((s) => s.id === fromId);
  const to = draft.seats.find((s) => s.id === toId);
  if (!from || !to) return draft;
  return {
    ...draft,
    seats: draft.seats.map((s) => {
      if (s.id === fromId) return { ...s, guestKey: to.guestKey };
      if (s.id === toId) return { ...s, guestKey: from.guestKey };
      return s;
    }),
  };
}

export type Point = { x: number; y: number };

/**
 * Центр крісла в координатах сцени-обгортки (до зуму): сцена повертається й масштабується
 * навколо свого центру, як transform [rotate, scale] у RN.
 */
export function seatPoint(
  at: { left: number; top: number },
  stage: { width: number; height: number; fit: number; rotation: number },
): Point {
  const dx = (at.left / 100 - 0.5) * stage.width;
  const dy = (at.top / 100 - 0.5) * stage.height;
  const rad = (stage.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: (stage.width * stage.fit) / 2 + (dx * cos - dy * sin) * stage.fit,
    y: (stage.height * stage.fit) / 2 + (dx * sin + dy * cos) * stage.fit,
  };
}

export function clampPreviewZoom(k: number) {
  "worklet";
  return Math.min(PREVIEW_MAX_ZOOM, Math.max(PREVIEW_MIN_ZOOM, k));
}

/** Зсув по осі для зуму навколо центру: вміст не від’їжджає від краю прев’ю. */
export function clampPreviewPan(t: number, size: number, k: number) {
  "worklet";
  const max = (size * (k - 1)) / 2;
  return Math.min(max, Math.max(-max, t));
}

/** Точка прев’ю на екрані → точка до зуму (зум k навколо центру c, зсув t). */
export function unzoom(p: number, c: number, t: number, k: number) {
  "worklet";
  return c + (p - c - t) / k;
}

/** Новий зсув, за якого точка f лишається на місці при зумі з k0 до k1. */
export function zoomPanAround(f: number, c: number, t0: number, k0: number, k1: number) {
  "worklet";
  return f - c - (k1 / k0) * (f - c - t0);
}

/** Найближче крісло в межах radius (індекс) або -1. */
export function nearestSeat(points: Point[], x: number, y: number, radius: number) {
  "worklet";
  let best = -1;
  let bestD = radius * radius;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (!p) continue;
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d <= bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
