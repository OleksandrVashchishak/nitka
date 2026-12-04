// Карта розсадки (.seat-plan-canvas на мобілці вебу) на Skia: столи, місця з ініціалами,
// імена («Показати імена»), дитячі крісла. План «вписаний» в область, поверх — pinch-zoom
// (1…4), зсув одним пальцем при зумі й подвійний тап (наблизити / повернути).
// Статичний вміст пишемо в SkPicture; жест міняє лише матрицю групи (без ререндерів React).
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from "@expo-google-fonts/montserrat";
import {
  Canvas,
  Group,
  Picture,
  PaintStyle,
  Skia,
  createPicture,
  useFont,
  type SkCanvas,
  type SkFont,
  type SkPaint,
} from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import { useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";

import { tableBodyDims } from "@/lib/seat-layout";
import {
  SIDE_NAME_MAX,
  SIDE_NAME_MIN,
  canvasContentSize,
  isRoundTable,
  seatInitials,
  seatNamePlacement,
  seatOffset,
  sideNameRoom,
  type PlanFlatGuest,
  type PlanTable,
} from "@/lib/seating-plan";
import { brand, cabinet } from "@/theme";
import { duration, easing } from "@/theme/motion";

import { clampPan, clampZoom, fitView, truncateText, wrapText, type Size } from "./plan-canvas-geometry";

// Розміри з .seat-plan.is-tab-map і .seat-plan-table / -seat-name (px вебу = pt)
const SEAT = 24;
const SEAT_EMPTY = 23;
const SEAT_DASH = [3, 2];
const TABLE_STROKE = 1.5;
const TABLE_RADIUS = 8;
const SHAPE_BAR = 48; // перекладина / ніжки Т- і П-форми
const SHAPE_JOIN = 40; // ніжка Т заходить під перекладину
const LABEL_GAP = 2;
const NAME_GAP = 2;
const NAME_ALT = 13; // .is-alt: через одне — далі від місця
const NAME_SIDE_GAP = 4;
const NAME_LINE = 1.15;
const NAME_LINES = 2;
const CHAIR = 14;
const CHAIR_OUT = 6; // right / bottom: -6px
const CHAIR_STEP = 12;
const CHAIR_BORDER = 1.5;
const DOUBLE_TAP_ZOOM = 2;
const RESET_THRESHOLD = 1.01;

type Fonts = { name: SkFont; initials: SkFont; label: SkFont; count: SkFont; chair: SkFont };

export type PlanCanvasProps = {
  tables: PlanTable[];
  guestMap: Map<string, PlanFlatGuest>;
  /** Колір місця гостя (з урахуванням вимкнених груп). */
  colorOf: (guestKey: string) => string;
  chairKidsOf: Map<string, string[]>;
  showNames: boolean;
};

export function SeatingPlanCanvas({ tables, guestMap, colorOf, chairKidsOf, showNames }: PlanCanvasProps) {
  const fonts = useFonts();
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const content = useMemo(() => canvasContentSize(tables), [tables]);
  const fit = useMemo(() => fitView(area, content), [area, content]);

  const picture = useMemo(
    () =>
      fonts
        ? createPicture((canvas) => drawPlan(canvas, { tables, guestMap, colorOf, chairKidsOf, showNames }, fonts), {
            width: content.width,
            height: content.height,
          })
        : null,
    [fonts, tables, guestMap, colorOf, chairKidsOf, showNames, content],
  );

  // Зум поверх «вписаного» вигляду: k ∈ [1, 4], зсув (x, y) — у пікселях екрана.
  const k = useSharedValue(1);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const start = useSharedValue({ k: 1, x: 0, y: 0, focalX: 0, focalY: 0 });

  const transform = useDerivedValue(() => [
    { translateX: fit.x + panX.get() },
    { translateY: fit.y + panY.get() },
    { scale: fit.scale * k.get() },
  ]);

  const clampTo = (nextK: number, x: number, y: number) => {
    "worklet";
    const s = fit.scale * nextK;
    k.set(nextK);
    panX.set(clampPan(x, fit.x, content.width * s, area.width));
    panY.set(clampPan(y, fit.y, content.height * s, area.height));
  };

  const animateTo = (nextK: number, x: number, y: number) => {
    "worklet";
    const s = fit.scale * nextK;
    const config = { duration: duration.base, easing: easing.standard };
    k.set(withTiming(nextK, config));
    panX.set(withTiming(clampPan(x, fit.x, content.width * s, area.width), config));
    panY.set(withTiming(clampPan(y, fit.y, content.height * s, area.height), config));
  };

  /** Новий зсув, за якого точка екрана (fx, fy) лишається над тим самим місцем плану. */
  const zoomAround = (fx: number, fy: number, fromK: number, fromX: number, fromY: number, toK: number) => {
    "worklet";
    const px = (fx - fit.x - fromX) / (fit.scale * fromK);
    const py = (fy - fit.y - fromY) / (fit.scale * fromK);
    return { x: fx - fit.x - px * fit.scale * toK, y: fy - fit.y - py * fit.scale * toK };
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      start.set({ k: k.get(), x: panX.get(), y: panY.get(), focalX: e.focalX, focalY: e.focalY });
    },
    onUpdate: (e) => {
      const from = start.get();
      const nextK = clampZoom(from.k * e.scale);
      const anchor = zoomAround(from.focalX, from.focalY, from.k, from.x, from.y, nextK);
      // Рух пальців під час щипка теж зсуває план (як two-finger pan у вебі).
      clampTo(nextK, anchor.x + e.focalX - from.focalX, anchor.y + e.focalY - from.focalY);
    },
    onDeactivate: () => {
      if (k.get() <= RESET_THRESHOLD) animateTo(1, 0, 0);
    },
  });

  const pan = usePanGesture({
    maxPointers: 1,
    onActivate: () => {
      start.set({ ...start.get(), x: panX.get(), y: panY.get() });
    },
    onUpdate: (e) => {
      const from = start.get();
      clampTo(k.get(), from.x + e.translationX, from.y + e.translationY);
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      if (k.get() > RESET_THRESHOLD) {
        animateTo(1, 0, 0);
        return;
      }
      const next = zoomAround(e.x, e.y, k.get(), panX.get(), panY.get(), DOUBLE_TAP_ZOOM);
      animateTo(DOUBLE_TAP_ZOOM, next.x, next.y);
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setArea({ width, height });
  }

  const seated = tables.reduce((n, t) => n + t.seats.filter((s) => s.guestKey).length, 0);
  const seats = tables.reduce((n, t) => n + t.seats.length, 0);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.area}
        onLayout={onLayout}
        testID="seat-plan-canvas"
        accessible
        accessibilityRole="image"
        accessibilityLabel={`План розсадки: столів ${tables.length}, зайнято місць ${seated} з ${seats}`}
      >
        <Canvas style={StyleSheet.absoluteFill}>
          {picture ? (
            <Group transform={transform}>
              <Picture picture={picture} />
            </Group>
          ) : null}
        </Canvas>
      </View>
    </GestureDetector>
  );
}

function useFonts(): Fonts | null {
  const name = useFont(Montserrat_500Medium, 9);
  const initials = useFont(Montserrat_700Bold, 9);
  const label = useFont(Montserrat_600SemiBold, 12);
  const count = useFont(Montserrat_400Regular, 11);
  const chair = useFont(Montserrat_700Bold, 7);
  return useMemo(
    () => (name && initials && label && count && chair ? { name, initials, label, count, chair } : null),
    [name, initials, label, count, chair],
  );
}

// ───────── Малювання

type DrawInput = Pick<PlanCanvasProps, "tables" | "guestMap" | "colorOf" | "chairKidsOf" | "showNames">;
type Point = { x: number; y: number };

function paint(color: string, stroke?: number, dash?: number[]): SkPaint {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  p.setColor(Skia.Color(color));
  if (stroke) {
    p.setStyle(PaintStyle.Stroke);
    p.setStrokeWidth(stroke);
  }
  if (dash) p.setPathEffect(Skia.PathEffect.MakeDash(dash, 0));
  return p;
}

const width = (font: SkFont) => (text: string) => font.measureText(text).width;

/** Базова лінія тексту, вертикально по центру рядка висотою `line` від `top`. */
function baseline(font: SkFont, top: number, line: number) {
  const { ascent, descent } = font.getMetrics();
  return top + (line - (descent - ascent)) / 2 - ascent;
}

function drawCentered(canvas: SkCanvas, text: string, cx: number, top: number, line: number, font: SkFont, p: SkPaint) {
  canvas.drawText(text, cx - width(font)(text) / 2, baseline(font, top, line), p, font);
}

function drawPlan(canvas: SkCanvas, input: DrawInput, fonts: Fonts) {
  const { tables, guestMap, colorOf, chairKidsOf, showNames } = input;
  const body = paint(cabinet.surface);
  const bodyStroke = paint(cabinet.seatPlanTableStroke, TABLE_STROKE);
  const ink = paint(brand.ink);
  const muted = paint(cabinet.seatMuted);
  const white = paint(cabinet.surface);
  const emptyStroke = paint(brand.ink, 1, SEAT_DASH);
  const nameRoom = showNames ? sideNameRoom(tables) : new Map<string, number>();
  const names: (() => void)[] = [];

  for (const table of tables) {
    const { w, h, scale } = tableBodyDims(table.kind, table.shape, table.seats.length);
    const cx = table.x + w / 2;
    const cy = table.y + h / 2;
    const rotation = table.rotation ?? 0;

    canvas.save();
    canvas.rotate(rotation, cx, cy);
    drawTableBody(canvas, table, { w, h, scale: scale ?? 1 }, body, bodyStroke);
    canvas.restore();

    // Підпис по центру, завжди прямо (.seat-plan-table-label з rotate(-deg)).
    const filled = table.seats.filter((s) => s.guestKey).length;
    const labelLine = fonts.label.getSize() + fonts.count.getSize() + LABEL_GAP;
    drawCentered(canvas, table.label, cx, cy - labelLine / 2, fonts.label.getSize(), fonts.label, ink);
    drawCentered(
      canvas,
      `${filled}/${table.seats.length}`,
      cx,
      cy - labelLine / 2 + fonts.label.getSize() + LABEL_GAP,
      fonts.count.getSize(),
      fonts.count,
      muted,
    );

    table.seats.forEach((seat, index) => {
      const at = seatCentre(table, index, { w, h }, rotation);
      const guest = seat.guestKey ? guestMap.get(seat.guestKey) : undefined;
      if (!guest || !seat.guestKey) {
        canvas.drawCircle(at.x, at.y, SEAT_EMPTY / 2, white);
        canvas.drawCircle(at.x, at.y, SEAT_EMPTY / 2, emptyStroke);
        return;
      }
      const color = paint(colorOf(seat.guestKey));
      canvas.drawCircle(at.x, at.y, SEAT / 2, color);
      drawCentered(canvas, seatInitials(guest.name), at.x, at.y - SEAT / 2, SEAT, fonts.initials, white);
      (chairKidsOf.get(seat.guestKey) ?? []).forEach((kidKey, i) => {
        const kid = guestMap.get(kidKey);
        const chairX = at.x + SEAT / 2 + CHAIR_OUT - CHAIR / 2 + i * CHAIR_STEP;
        const chairY = at.y + SEAT / 2 + CHAIR_OUT - CHAIR / 2;
        canvas.drawCircle(chairX, chairY, CHAIR / 2, white);
        canvas.drawCircle(chairX, chairY, CHAIR / 2 - CHAIR_BORDER, color);
        if (kid) drawCentered(canvas, seatInitials(kid.name).slice(0, 1), chairX, chairY - CHAIR / 2, CHAIR, fonts.chair, white);
      });

      if (!showNames) return;
      const room = nameRoom.get(`${table.id}:${seat.id}`) ?? SIDE_NAME_MAX;
      if (room < SIDE_NAME_MIN) return;
      // Імена — після всіх столів, щоб сусідній стіл їх не перекривав.
      names.push(() => drawSeatName(canvas, guest.name, at, seatNamePlacement(table, index), room, fonts.name, ink));
    });
  }
  for (const draw of names) draw();
}

function seatCentre(table: PlanTable, index: number, body: { w: number; h: number }, rotation: number): Point {
  const off = seatOffset(table, index);
  const dx = off.x - body.w / 2;
  const dy = off.y - body.h / 2;
  const rad = (rotation * Math.PI) / 180;
  const cx = table.x + body.w / 2;
  const cy = table.y + body.h / 2;
  return { x: cx + dx * Math.cos(rad) - dy * Math.sin(rad), y: cy + dx * Math.sin(rad) + dy * Math.cos(rad) };
}

function drawTableBody(
  canvas: SkCanvas,
  table: PlanTable,
  { w, h, scale }: { w: number; h: number; scale: number },
  fill: SkPaint,
  stroke: SkPaint,
) {
  const rect = (x: number, y: number, rw: number, rh: number) => {
    const rr = Skia.RRectXY(Skia.XYWHRect(table.x + x, table.y + y, rw, rh), TABLE_RADIUS, TABLE_RADIUS);
    canvas.drawRRect(rr, fill);
    canvas.drawRRect(rr, stroke);
  };
  if (isRoundTable(table)) {
    canvas.drawCircle(table.x + w / 2, table.y + h / 2, w / 2, fill);
    canvas.drawCircle(table.x + w / 2, table.y + h / 2, w / 2, stroke);
    return;
  }
  const bar = SHAPE_BAR * scale;
  if (table.kind === "t-shape") {
    const join = SHAPE_JOIN * scale;
    rect(0, 0, w, bar);
    rect(w / 2 - bar / 2, join, bar, h - join);
    return;
  }
  if (table.kind === "p-shape") {
    const inset = SHAPE_JOIN * scale;
    rect(inset, 0, w - inset * 2, bar);
    rect(0, 0, bar, h);
    rect(w - bar, 0, bar, h);
    return;
  }
  rect(0, 0, w, h);
}

function drawSeatName(
  canvas: SkCanvas,
  name: string,
  at: Point,
  placement: ReturnType<typeof seatNamePlacement>,
  room: number,
  font: SkFont,
  p: SkPaint,
) {
  const size = font.getSize();
  const measure = width(font);
  if (placement.side === "left" || placement.side === "right") {
    const line = size * NAME_LINE;
    const lines = wrapText(name, room, NAME_LINES, measure);
    let top = at.y - (lines.length * line) / 2;
    // .is-right — вирівнювання ліворуч від місця, .is-left — праворуч до місця.
    for (const text of lines) {
      const x =
        placement.side === "right" ? at.x + SEAT / 2 + NAME_SIDE_GAP : at.x - SEAT / 2 - NAME_SIDE_GAP - measure(text);
      canvas.drawText(text, x, baseline(font, top, line), p, font);
      top += line;
    }
    return;
  }
  const line = size * NAME_LINE;
  const text = truncateText(name, SIDE_NAME_MAX, measure);
  const gap = placement.alt ? NAME_ALT : NAME_GAP;
  const top = placement.side === "top" ? at.y - SEAT / 2 - gap - line : at.y + SEAT / 2 + gap;
  drawCentered(canvas, text, at.x, top, line, font, p);
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: cabinet.background,
  },
});
