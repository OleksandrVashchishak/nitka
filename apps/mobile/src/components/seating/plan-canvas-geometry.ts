// Геометрія полотна плану: «вписати» план у область (mobileFit вебу), межі зсуву при зумі,
// центри місць і пошук місця / стола під пальцем, перенос і обрізання імен
// (у Skia немає CSS ellipsis / line-clamp).
import { tableBodyDims } from "@/lib/seat-layout";
import {
  CANVAS_PAD,
  GRID,
  SEAT_BLEED,
  isRoundTable,
  seatOffset,
  snap,
  tableBodySize,
  type PlanTable,
} from "@/lib/seating-plan";

export type Size = { width: number; height: number };
export type Fit = { scale: number; x: number; y: number };

/** Як mobileFit у seating-plan.tsx: весь план у видимій області, не більше 1:1, по центру. */
export function fitView(area: Size, content: Size): Fit {
  if (area.width < 1 || area.height < 1) return { scale: 1, x: 0, y: 0 };
  const scale = Math.min(1, area.width / content.width, area.height / content.height);
  return {
    scale,
    x: (area.width - content.width * scale) / 2,
    y: (area.height - content.height * scale) / 2,
  };
}

/** Можна віддалити далі за «вписаний» вигляд — щоб бачити порожнє поле довкола, як у Figma. */
export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 4;

export function clampZoom(k: number) {
  "worklet";
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));
}

/** Скільки плану (px екрана) лишається видно, коли його відвели за край. */
export const PAN_KEEP_VISIBLE = 80;

/**
 * Зсув (поверх «вписаного» положення) по одній осі. Робоче поле ширше за екран:
 * план можна відвести за будь-який край, аж поки від нього лишиться PAN_KEEP_VISIBLE.
 */
export function clampPan(pan: number, fitOffset: number, contentScreen: number, area: number) {
  "worklet";
  const keep = Math.min(PAN_KEEP_VISIBLE, contentScreen, area);
  const min = keep - contentScreen - fitOffset;
  const max = area - keep - fitOffset;
  return Math.min(max, Math.max(min, pan));
}

export type Point = { x: number; y: number };

/**
 * У рядах (довгий стіл, президіум) місця відсунуті від стола далі, ніж на вебі:
 * між місцем і столом стає кожне друге ім’я (одне ім’я над місцем, сусіднє — під ним).
 */
export const ROW_SEAT_EXTRA = 14;
/** Висота рядка імені над крайнім кріслом ряду (9px × 1.15 і зазор). */
const ROW_NAME_ROOM = 14;

/** Центр місця на плані з урахуванням повороту стола. */
export function seatCentre(table: PlanTable, index: number): Point {
  const { w, h } = tableBodyDims(table.kind, table.shape, table.seats.length);
  const off = seatOffset(table, index);
  const dx = off.x - w / 2;
  const away = isRoundTable(table) ? 0 : off.y < h / 2 ? -ROW_SEAT_EXTRA : ROW_SEAT_EXTRA;
  const dy = off.y - h / 2 + away;
  const rad = ((table.rotation ?? 0) * Math.PI) / 180;
  const cx = table.x + w / 2;
  const cy = table.y + h / 2;
  return { x: cx + dx * Math.cos(rad) - dy * Math.sin(rad), y: cy + dx * Math.sin(rad) + dy * Math.cos(rad) };
}

/**
 * Ціль під пальцем: місце (центр) або стіл (центр, половини розмірів, поворот).
 * Плоский обʼєкт — його читає воркл жесту на UI-потоці.
 */
export type HitTarget = {
  kind: "seat" | "table";
  tableId: string;
  /** Для місця — id місця, для стола — "" */
  seatId: string;
  guestKey: string | null;
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  rotation: number;
  round: boolean;
};

export function buildHitTargets(tables: PlanTable[]): HitTarget[] {
  const out: HitTarget[] = [];
  for (const table of tables) {
    const { w, h } = tableBodyDims(table.kind, table.shape, table.seats.length);
    table.seats.forEach((seat, index) => {
      const at = seatCentre(table, index);
      out.push({
        kind: "seat",
        tableId: table.id,
        seatId: seat.id,
        guestKey: seat.guestKey,
        x: at.x,
        y: at.y,
        halfW: 0,
        halfH: 0,
        rotation: 0,
        round: true,
      });
    });
    out.push({
      kind: "table",
      tableId: table.id,
      seatId: "",
      guestKey: null,
      x: table.x + w / 2,
      y: table.y + h / 2,
      halfW: w / 2,
      halfH: h / 2,
      rotation: table.rotation ?? 0,
      round: isRoundTable(table),
    });
  }
  return out;
}

/**
 * Що під точкою плану: найближче місце в радіусі `seatRadius`, інакше стіл,
 * у межах якого точка (Т- і П-форми — по габаритах). -1 — нічого.
 */
export function hitTest(targets: HitTarget[], x: number, y: number, seatRadius: number): number {
  "worklet";
  let best = -1;
  let bestDist = seatRadius;
  for (let i = 0; i < targets.length; i += 1) {
    const t = targets[i];
    if (t.kind !== "seat") continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= bestDist) {
      best = i;
      bestDist = d;
    }
  }
  if (best >= 0) return best;
  for (let i = targets.length - 1; i >= 0; i -= 1) {
    const t = targets[i];
    if (t.kind !== "table") continue;
    const rad = (-t.rotation * Math.PI) / 180;
    const dx = x - t.x;
    const dy = y - t.y;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    const inside = t.round ? Math.hypot(lx, ly) <= t.halfW : Math.abs(lx) <= t.halfW && Math.abs(ly) <= t.halfH;
    if (inside) return i;
  }
  return -1;
}

/** Точка екрана → точка плану (вписаний вигляд + зум k + зсув). */
export function screenToPlan(sx: number, sy: number, fit: Fit, k: number, panX: number, panY: number): Point {
  "worklet";
  const s = fit.scale * k;
  return { x: (sx - fit.x - panX) / s, y: (sy - fit.y - panY) / s };
}

const ELLIPSIS = "…";

/** Обрізає рядок до ширини з «…» (text-overflow: ellipsis). */
export function truncateText(text: string, maxWidth: number, measure: (s: string) => number) {
  if (measure(text) <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid).trimEnd() + ELLIPSIS) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? text.slice(0, lo).trimEnd() + ELLIPSIS : ELLIPSIS;
}

/** Ім’я в один рядок: не влазить — «Мандра Е.» замість «Мандра Еп…», далі вже обрізаємо. */
export function shortName(text: string, maxWidth: number, measure: (s: string) => number) {
  const name = text.trim();
  if (measure(name) <= maxWidth) return name;
  const [first, ...rest] = name.split(/\s+/);
  const last = rest.at(-1);
  if (first && last) {
    const initial = `${first} ${last[0]}.`;
    if (measure(initial) <= maxWidth) return initial;
  }
  return truncateText(first ?? name, maxWidth, measure);
}

/** Перенос по словах у `maxLines` рядків; останній обрізається з «…» (-webkit-line-clamp). */
export function wrapText(text: string, maxWidth: number, maxLines: number, measure: (s: string) => number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let i = 0;
  while (i < words.length && lines.length < maxLines) {
    let line = words[i];
    i += 1;
    while (i < words.length && measure(`${line} ${words[i]}`) <= maxWidth) {
      line = `${line} ${words[i]}`;
      i += 1;
    }
    lines.push(line);
  }
  if (i < words.length && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${words.slice(i).join(" ")}`;
  }
  return lines.map((line) => truncateText(line, maxWidth, measure));
}

/** Скільки плану лівіше / вище нуля малюємо, поки стіл тягнуть за край. */
export const DRAG_ROOM = 2000;

/**
 * Стіл стоїть біля лівого / верхнього краю або його відтягли за край — крісла й імена
 * вилазять за межі плану й обрізаються. Зсуваємо всі столи разом, щоб від найлівішого
 * (найвищого) крісла до краю було CANVAS_PAD. Той самий масив, якщо зсув не потрібен.
 */
export function keepPlanInBounds(tables: PlanTable[]): PlanTable[] {
  let minX = Infinity;
  let minY = Infinity;
  for (const table of tables) {
    const { w, h } = tableBodySize(table);
    const rot = Math.abs(table.rotation ?? 0) % 180;
    const rad = (rot * Math.PI) / 180;
    const bw = Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad));
    const bh = Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad));
    // Ряди: крісла відсунуті на ROW_SEAT_EXTRA, над ними ще рядок імені.
    const bleed = isRoundTable(table) ? SEAT_BLEED : SEAT_BLEED + ROW_SEAT_EXTRA + ROW_NAME_ROOM;
    minX = Math.min(minX, table.x + w / 2 - bw / 2 - bleed);
    minY = Math.min(minY, table.y + h / 2 - bh / 2 - bleed);
  }
  const dx = minX < CANVAS_PAD / 2 ? snap(CANVAS_PAD - minX) : 0;
  const dy = minY < CANVAS_PAD / 2 ? snap(CANVAS_PAD - minY) : 0;
  if (dx === 0 && dy === 0) return tables;
  return tables.map((t) => ({ ...t, x: t.x + dx, y: t.y + dy }));
}

/** Стіл під пальцем: як moveTable, але й лівіше / вище нуля — межі вирівнює keepPlanInBounds. */
export function moveTableFree(tables: PlanTable[], id: string, x: number, y: number): PlanTable[] {
  const nx = Math.round(x / GRID) * GRID;
  const ny = Math.round(y / GRID) * GRID;
  return tables.some((t) => t.id === id && (t.x !== nx || t.y !== ny))
    ? tables.map((t) => (t.id === id ? { ...t, x: nx, y: ny } : t))
    : tables;
}
