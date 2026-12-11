// Карта розсадки (.seat-plan-canvas на мобілці вебу) на Skia: столи, місця з ініціалами,
// імена («Показати імена»), дитячі крісла. План «вписаний» в область, поверх — pinch-zoom
// (1…4), зсув одним пальцем при зумі й подвійний тап (наблизити / повернути).
// Палець на гостеві тягне гостя (кружечок з іменем над пальцем, підсвітка місця чи стола),
// палець на столі — стіл (зі снапом до сітки), тап по місцю — onSeatPress, по столу — onTablePress.
// Статичний вміст пишемо в SkPicture; жест міняє лише матриці груп (без ререндерів React).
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
  type SkPicture,
} from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, { useDerivedValue, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useTransitionDone } from "@/hooks/use-transition-done";
import { haptics } from "@/lib/haptics";
import { tableBodyDims } from "@/lib/seat-layout";
import {
  GRID,
  SIDE_NAME_MAX,
  SIDE_NAME_MIN,
  canvasContentSize,
  isRoundTable,
  seatInitials,
  seatNamePlacement,
  type SeatNamePlacement,
  sideNameRoom,
  type PlanFlatGuest,
  type PlanTable,
} from "@/lib/seating-plan";
import { brand, cabinet } from "@/theme";
import { duration, enterFade, spring } from "@/theme/motion";

import {
  buildHitTargets,
  clampPan,
  clampZoom,
  DRAG_ROOM,
  fitView,
  hitTest,
  screenToPlan,
  seatCentre,
  shortName,
  truncateText,
  wrapText,
  type HitTarget,
  type Point,
  type Size,
} from "./plan-canvas-geometry";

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
/** Ряд від 45° до 135° вважаємо вертикальним: імена — збоку. */
const VERTICAL_FROM = 45;
const NAME_SIDE_GAP = 4;
const NAME_LINE = 1.15;
const NAME_LINES = 2;
const CHAIR = 14;
const CHAIR_OUT = 6; // right / bottom: -6px
const CHAIR_STEP = 12;
const CHAIR_BORDER = 1.5;
const DOUBLE_TAP_ZOOM = 2;
/** «Показати на карті»: наближення й скільки триває підсвітка місця. */
const FOCUS_ZOOM = 2.5;
const FOCUS_HIGHLIGHT_MS = 2500;
/** Скільки після відпускання стола чекаємо на вирівняний план, щоб утримати стіл на місці. */
const DROP_ANCHOR_MS = 1000;
/** Щипок закінчився майже на «вписаному» масштабі — доводимо рівно до нього. */
const SNAP_TO_FIT = 0.06;
/** Палець біля краю під час перетягування — карта їде сама (px за оновлення). */
const EDGE_ZONE = 48;
const EDGE_STEP = 8;
// Перетягування (.is-dragging, .is-drop-target, .seat-plan-drag-ghost)
const DRAGGED_SEAT_OPACITY = 0.4;
const DROP_BORDER = 1.5;
const DROP_GLOW = 3;
const TABLE_DROP_RING = 2;
/** Мінімальна зона дотику місця на екрані (місце на вписаному плані дрібне). */
const SEAT_TOUCH = 44; // мінімальна зона дотику iOS — по маленькому місцю палець не промахується
const GHOST_WIDTH = 80;
const GHOST_DOT = 26;
const GHOST_GAP = 2;
const GHOST_LIFT = 64; // кружечок над пальцем: translate(x - 40, y - 64)

const MODE_NONE = 0;
const MODE_PAN = 1;
const MODE_GUEST = 2;
const MODE_TABLE = 3;

export type PlanFonts = { name: SkFont; initials: SkFont; label: SkFont; count: SkFont; chair: SkFont };
type Fonts = PlanFonts;

/** Куди кинули гостя: місце або стіл (тоді — на перше вільне місце). */
export type GuestDropTarget = { kind: "seat" | "table"; tableId: string; seatId: string };

export type PlanCanvasProps = {
  tables: PlanTable[];
  guestMap: Map<string, PlanFlatGuest>;
  /** Колір місця гостя (з урахуванням вимкнених груп). */
  colorOf: (guestKey: string) => string;
  chairKidsOf: Map<string, string[]>;
  showNames: boolean;
  /** Тап по місцю (порожньому — guestKey null). */
  onSeatPress: (tableId: string, seatId: string, guestKey: string | null) => void;
  /** Тап по столу — картка столу. */
  onTablePress: (tableId: string) => void;
  onGuestDrop: (guestKey: string, target: GuestDropTarget) => void;
  /** Стіл тягнуть: нове положення лівого верхнього кута (без снапу). */
  onTableMove: (tableId: string, x: number, y: number) => void;
  /** Стіл узяли пальцем / відпустили — для «Скасувати». */
  onTableDragStart?: (tableId: string) => void;
  onTableDragEnd?: (tableId: string) => void;
  /** «Показати на карті»: наблизити до місця й підсвітити його; новий nonce — новий показ. */
  focus?: PlanFocus | null;
};

export type PlanFocus = { tableId: string; seatId: string; nonce: number };

type GuestDrag = { key: string; ghost: SkPicture };

export function SeatingPlanCanvas({
  tables,
  guestMap,
  colorOf,
  chairKidsOf,
  showNames,
  onSeatPress,
  onTablePress,
  onGuestDrop,
  onTableMove,
  onTableDragStart,
  onTableDragEnd,
  focus,
}: PlanCanvasProps) {
  const fonts = usePlanFonts();
  const [area, setArea] = useState<Size>({ width: 0, height: 0 });
  const liveContent = useMemo(() => canvasContentSize(tables), [tables]);
  // Поки тягнуть стіл, розмір плану не міняємо — інакше вигляд «їде» під пальцем.
  const [frozenContent, setFrozenContent] = useState<Size | null>(null);
  const content = frozenContent ?? liveContent;
  const fit = useMemo(() => fitView(area, content), [area, content]);
  const targets = useMemo(() => buildHitTargets(tables), [tables]);
  const [guestDrag, setGuestDrag] = useState<GuestDrag | null>(null);
  const [dropIndex, setDropIndex] = useState(-1);
  const dropTarget = guestDrag && dropIndex >= 0 ? (targets[dropIndex] ?? null) : null;

  const picture = useMemo(
    () =>
      fonts
        ? createPicture(
            (canvas) =>
              drawPlan(
                canvas,
                { tables, guestMap, colorOf, chairKidsOf, showNames, draggingKey: guestDrag?.key ?? null },
                fonts,
              ),
            // Запас лівіше / вище нуля: стіл, відтягнутий за край, не обрізається, поки його тримають.
            Skia.XYWHRect(
              -DRAG_ROOM,
              -DRAG_ROOM,
              Math.max(content.width, liveContent.width) + DRAG_ROOM,
              Math.max(content.height, liveContent.height) + DRAG_ROOM,
            ),
          )
        : null,
    [fonts, tables, guestMap, colorOf, chairKidsOf, showNames, guestDrag, content, liveContent],
  );
  const dropPicture = useMemo(
    () => (dropTarget ? createPicture((canvas) => drawDropTarget(canvas, dropTarget, tables)) : null),
    [dropTarget, tables],
  );

  // Зум поверх «вписаного» вигляду: k ∈ [0.4, 4] (менше 1 — віддалено за «вписаний» вигляд), зсув (x, y) — у пікселях екрана.
  const k = useSharedValue(1);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const start = useSharedValue({ k: 1, x: 0, y: 0, focalX: 0, focalY: 0 });
  /** Що тягне палець: карту, гостя чи стіл; для стола — початкове й останнє (снап) положення. */
  const drag = useSharedValue({ mode: MODE_NONE, key: "", tableId: "", ox: 0, oy: 0, px: 0, py: 0, lastX: 0, lastY: 0, hover: -1 });
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);

  const transform = useDerivedValue(() => [
    { translateX: fit.x + panX.get() },
    { translateY: fit.y + panY.get() },
    { scale: fit.scale * k.get() },
  ]);
  const ghostTransform = useDerivedValue(() => [
    { translateX: ghostX.get() - GHOST_WIDTH / 2 },
    { translateY: ghostY.get() - GHOST_LIFT },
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
    k.set(withSpring(nextK, spring.settle));
    panX.set(withSpring(clampPan(x, fit.x, content.width * s, area.width), spring.settle));
    panY.set(withSpring(clampPan(y, fit.y, content.height * s, area.height), spring.settle));
  };

  /** Новий зсув, за якого точка екрана (fx, fy) лишається над тим самим місцем плану. */
  const zoomAround = (fx: number, fy: number, fromK: number, fromX: number, fromY: number, toK: number) => {
    "worklet";
    const px = (fx - fit.x - fromX) / (fit.scale * fromK);
    const py = (fy - fit.y - fromY) / (fit.scale * fromK);
    return { x: fx - fit.x - px * fit.scale * toK, y: fy - fit.y - py * fit.scale * toK };
  };

  /** Під час перетягування палець біля краю області — зсуваємо карту в той бік. */
  const edgePan = (sx: number, sy: number) => {
    "worklet";
    const dx = sx < EDGE_ZONE ? EDGE_STEP : sx > area.width - EDGE_ZONE ? -EDGE_STEP : 0;
    const dy = sy < EDGE_ZONE ? EDGE_STEP : sy > area.height - EDGE_ZONE ? -EDGE_STEP : 0;
    if (dx !== 0 || dy !== 0) clampTo(k.get(), panX.get() + dx, panY.get() + dy);
  };

  /** Індекс цілі під точкою екрана; зона місця — не менша за SEAT_TOUCH на екрані. */
  const targetAt = (sx: number, sy: number) => {
    "worklet";
    const p = screenToPlan(sx, sy, fit, k.get(), panX.get(), panY.get());
    const radius = Math.max(SEAT / 2 + 2, SEAT_TOUCH / 2 / (fit.scale * k.get()));
    return hitTest(targets, p.x, p.y, radius);
  };

  // Де на екрані відпустили стіл; діє лише одразу після відпускання.
  const dropAnchor = useRef<{ tableId: string; sx: number; sy: number; at: number } | null>(null);
  useEffect(() => {
    const anchor = dropAnchor.current;
    dropAnchor.current = null;
    if (!anchor || Date.now() - anchor.at > DROP_ANCHOR_MS) return;
    const t = targets.find((target) => target.kind === "table" && target.tableId === anchor.tableId);
    if (!t) return;
    const s = fit.scale * k.get();
    clampTo(k.get(), anchor.sx - fit.x - t.x * s, anchor.sy - fit.y - t.y * s);
    // Лише коли прийшов план після відпускання стола.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets, fit]);

  // «Показати на карті»: наближаємо так, щоб місце було в центрі, і підсвічуємо його на кілька секунд.
  const [focusIndex, setFocusIndex] = useState(-1);
  const [shownFocus, setShownFocus] = useState(0);
  const focusTarget = focusIndex >= 0 ? (targets[focusIndex] ?? null) : null;
  const focusPicture = useMemo(
    () => (focusTarget ? createPicture((canvas) => drawDropTarget(canvas, focusTarget, tables)) : null),
    [focusTarget, tables],
  );
  if (focus && focus.nonce !== shownFocus && area.width > 0) {
    setShownFocus(focus.nonce);
    setFocusIndex(targets.findIndex((t) => t.kind === "seat" && t.tableId === focus.tableId && t.seatId === focus.seatId));
  }
  useEffect(() => {
    if (!focusTarget) return;
    const s = fit.scale * FOCUS_ZOOM;
    animateTo(FOCUS_ZOOM, area.width / 2 - fit.x - focusTarget.x * s, area.height / 2 - fit.y - focusTarget.y * s);
    haptics.selection();
    const timer = setTimeout(() => setFocusIndex(-1), FOCUS_HIGHLIGHT_MS);
    return () => clearTimeout(timer);
    // Лише новий показ; зміна плану під час підсвітки не перезапускає наближення.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownFocus]);

  function beginGuestDrag(key: string) {
    const guest = guestMap.get(key);
    if (!guest || !fonts) return;
    haptics.drag();
    setDropIndex(-1);
    setGuestDrag({ key, ghost: createPicture((canvas) => drawGhost(canvas, guest.name, colorOf(key), fonts)) });
  }

  function endGuestDrag(key: string, index: number, dropped: boolean) {
    setGuestDrag(null);
    setDropIndex(-1);
    const target = index >= 0 ? targets[index] : undefined;
    if (dropped && target) onGuestDrop(key, { kind: target.kind, tableId: target.tableId, seatId: target.seatId });
  }

  function beginTableDrag(tableId: string) {
    haptics.drag();
    setFrozenContent(liveContent);
    onTableDragStart?.(tableId);
  }

  function endTableDrag(tableId: string) {
    // План після відпускання може зсунутися (вирівнювання меж) — тримаємо стіл там, де його відпустили.
    const t = targets.find((target) => target.kind === "table" && target.tableId === tableId);
    if (t) {
      const s = fit.scale * k.get();
      dropAnchor.current = { tableId, sx: fit.x + panX.get() + t.x * s, sy: fit.y + panY.get() + t.y * s, at: Date.now() };
    }
    setFrozenContent(null);
    onTableDragEnd?.(tableId);
  }

  function pressTarget(index: number) {
    const target = targets[index];
    if (target?.kind === "seat") onSeatPress(target.tableId, target.seatId, target.guestKey);
    else if (target?.kind === "table") onTablePress(target.tableId);
  }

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
      if (Math.abs(k.get() - 1) <= SNAP_TO_FIT) animateTo(1, panX.get(), panY.get());
    },
  });

  const pan = usePanGesture({
    maxPointers: 1,
    onBegin: (e) => {
      const i = targetAt(e.x, e.y);
      const t = i >= 0 ? targets[i] : null;
      const base = { key: "", tableId: "", ox: 0, oy: 0, px: panX.get(), py: panY.get(), lastX: 0, lastY: 0, hover: -1 };
      if (t && t.kind === "seat" && t.guestKey) {
        drag.set({ ...base, mode: MODE_GUEST, key: t.guestKey });
      } else if (t && t.kind === "table") {
        const ox = t.x - t.halfW;
        const oy = t.y - t.halfH;
        drag.set({ ...base, mode: MODE_TABLE, tableId: t.tableId, ox, oy, lastX: ox, lastY: oy });
      } else {
        drag.set({ ...base, mode: MODE_PAN });
      }
    },
    onActivate: (e) => {
      const d = drag.get();
      if (d.mode === MODE_GUEST) {
        ghostX.set(e.x);
        ghostY.set(e.y);
        scheduleOnRN(beginGuestDrag, d.key);
      } else if (d.mode === MODE_TABLE) {
        scheduleOnRN(beginTableDrag, d.tableId);
      } else {
        start.set({ ...start.get(), x: panX.get(), y: panY.get() });
      }
    },
    onUpdate: (e) => {
      const d = drag.get();
      if (d.mode === MODE_GUEST || d.mode === MODE_TABLE) edgePan(e.x, e.y);
      if (d.mode === MODE_GUEST) {
        ghostX.set(e.x);
        ghostY.set(e.y);
        const i = targetAt(e.x, e.y);
        if (i !== d.hover) {
          drag.set({ ...d, hover: i });
          scheduleOnRN(setDropIndex, i);
        }
        return;
      }
      if (d.mode === MODE_TABLE) {
        const s = fit.scale * k.get();
        // Карта могла поїхати біля краю — віднімаємо цей зсув, щоб стіл лишався під пальцем.
        const x = d.ox + (e.translationX - (panX.get() - d.px)) / s;
        const y = d.oy + (e.translationY - (panY.get() - d.py)) / s;
        const snapX = Math.round(x / GRID) * GRID;
        const snapY = Math.round(y / GRID) * GRID;
        if (snapX !== d.lastX || snapY !== d.lastY) {
          drag.set({ ...d, lastX: snapX, lastY: snapY });
          scheduleOnRN(onTableMove, d.tableId, x, y);
        }
        return;
      }
      const from = start.get();
      clampTo(k.get(), from.x + e.translationX, from.y + e.translationY);
    },
    onDeactivate: (e) => {
      const d = drag.get();
      if (d.mode === MODE_GUEST) scheduleOnRN(endGuestDrag, d.key, d.hover, !e.canceled);
      if (d.mode === MODE_TABLE) scheduleOnRN(endTableDrag, d.tableId);
      drag.set({ ...d, mode: MODE_NONE });
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      if (Math.abs(k.get() - 1) > SNAP_TO_FIT) {
        animateTo(1, 0, 0);
        return;
      }
      const next = zoomAround(e.x, e.y, k.get(), panX.get(), panY.get(), DOUBLE_TAP_ZOOM);
      animateTo(DOUBLE_TAP_ZOOM, next.x, next.y);
    },
  });

  const singleTap = useTapGesture({
    onActivate: (e) => {
      const i = targetAt(e.x, e.y);
      if (i >= 0) scheduleOnRN(pressTarget, i);
    },
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const gesture = useSimultaneousGestures(pinch, pan, taps);
  const ready = useTransitionDone();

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
        {/* Полотно Skia — після переходу екрана й з м'яким fade, щоб перехід не гальмував. */}
        {ready ? (
          <Animated.View style={StyleSheet.absoluteFill} entering={enterFade(duration.slow)}>
            <Canvas style={StyleSheet.absoluteFill}>
              {picture ? (
                <Group transform={transform}>
                  <Picture picture={picture} />
                  {dropPicture ? <Picture picture={dropPicture} /> : null}
                  {focusPicture ? <Picture picture={focusPicture} /> : null}
                </Group>
              ) : null}
              {guestDrag ? (
                <Group transform={ghostTransform}>
                  <Picture picture={guestDrag.ghost} />
                </Group>
              ) : null}
            </Canvas>
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** Шрифти плану (Montserrat, як .seat-plan-* вебу); null — ще вантажаться. */
export function usePlanFonts(): Fonts | null {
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

/** Найбільша сторона картинки для PDF: більше — Skia може не дати поверхню. */
const PRINT_MAX_SIDE = 4096;
const PRINT_SCALE = 3;

/**
 * «Зберегти PDF»: план з іменами в PNG (base64) — рамка по столах (planPrintBounds вебу).
 * Повертає null, якщо Skia не дала поверхню.
 */
export function renderPlanPng(
  input: Pick<PlanCanvasProps, "tables" | "guestMap" | "colorOf" | "chairKidsOf">,
  fonts: PlanFonts,
  bounds: { width: number; height: number; dx: number; dy: number },
): string | null {
  const scale = Math.min(PRINT_SCALE, PRINT_MAX_SIDE / Math.max(bounds.width, bounds.height));
  const surface = Skia.Surface.MakeOffscreen(Math.round(bounds.width * scale), Math.round(bounds.height * scale));
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color(cabinet.surface));
  canvas.scale(scale, scale);
  canvas.translate(bounds.dx, bounds.dy);
  drawPlan(canvas, { ...input, showNames: true, draggingKey: null }, fonts);
  surface.flush();
  return surface.makeImageSnapshot().encodeToBase64();
}

// ───────── Малювання

type DrawInput = Pick<PlanCanvasProps, "tables" | "guestMap" | "colorOf" | "chairKidsOf" | "showNames"> & {
  /** Гість, якого зараз тягнуть: його місце блідне, порожні місця — блакитні. */
  draggingKey: string | null;
};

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
  const { tables, guestMap, colorOf, chairKidsOf, showNames, draggingKey } = input;
  const body = paint(cabinet.surface);
  const bodyStroke = paint(cabinet.seatPlanTableStroke, TABLE_STROKE);
  const ink = paint(brand.ink);
  const muted = paint(cabinet.seatMuted);
  const white = paint(cabinet.surface);
  const emptyStroke = paint(draggingKey ? cabinet.seatPlanEmptyDragging : brand.ink, 1, SEAT_DASH);
  const fade = Skia.Paint();
  fade.setAlphaf(DRAGGED_SEAT_OPACITY);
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
      const at = seatCentre(table, index);
      const guest = seat.guestKey ? guestMap.get(seat.guestKey) : undefined;
      if (!guest || !seat.guestKey) {
        canvas.drawCircle(at.x, at.y, SEAT_EMPTY / 2, white);
        canvas.drawCircle(at.x, at.y, SEAT_EMPTY / 2, emptyStroke);
        return;
      }
      const dragged = seat.guestKey === draggingKey;
      if (dragged) canvas.saveLayer(fade);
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
      if (dragged) canvas.restore();

      if (!showNames) return;
      const room = nameRoom.get(`${table.id}:${seat.id}`) ?? SIDE_NAME_MAX;
      if (room < SIDE_NAME_MIN) return;
      // Імена — після всіх столів, щоб сусідній стіл їх не перекривав.
      names.push(() => drawSeatName(canvas, guest.name, at, namePlacement(table, index, at.x - cx), room, fonts.name, ink));
    });
  }
  for (const draw of names) draw();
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

/**
 * Де ім’я. Ряд, повернутий вертикально (довгий стіл на 90°), — імена збоку назовні:
 * над / під місцем у стовпчику вони налазили б на сусідів.
 */
function namePlacement(table: PlanTable, index: number, dxFromCentre: number): SeatNamePlacement {
  if (!isRoundTable(table)) {
    const rot = (((table.rotation ?? 0) % 180) + 180) % 180;
    if (rot > VERTICAL_FROM && rot < 180 - VERTICAL_FROM) {
      return { side: dxFromCentre > 0 ? "right" : "left", alt: false, wrap: true };
    }
  }
  return seatNamePlacement(table, index);
}

function drawSeatName(
  canvas: SkCanvas,
  name: string,
  at: Point,
  placement: SeatNamePlacement,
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
  const text = shortName(name, SIDE_NAME_MAX, measure);
  // Ряди: кожне друге ім’я — з боку стола (між місцем і столом), щоб не було двох поверхів імен.
  const above = placement.alt ? placement.side === "bottom" : placement.side === "top";
  const top = above ? at.y - SEAT / 2 - NAME_GAP - line : at.y + SEAT / 2 + NAME_GAP;
  drawCentered(canvas, text, at.x, top, line, font, p);
}

/** Підсвітка цілі під гостем: місце — блакитна рамка й ореол, стіл — рамка корпусу. */
function drawDropTarget(canvas: SkCanvas, target: HitTarget, tables: PlanTable[]) {
  if (target.kind === "seat") {
    const r = (target.guestKey ? SEAT : SEAT_EMPTY) / 2;
    canvas.drawCircle(
      target.x,
      target.y,
      r + DROP_GLOW / 2,
      paint(target.guestKey ? cabinet.seatPlanDropGlowTaken : cabinet.seatPlanDropGlow, DROP_GLOW),
    );
    if (!target.guestKey) canvas.drawCircle(target.x, target.y, r, paint(cabinet.seatPlanDropFill));
    canvas.drawCircle(target.x, target.y, r - DROP_BORDER / 2, paint(cabinet.seatPlanDrop, DROP_BORDER));
    return;
  }
  const table = tables.find((t) => t.id === target.tableId);
  if (!table) return;
  const { w, h, scale } = tableBodyDims(table.kind, table.shape, table.seats.length);
  canvas.save();
  canvas.rotate(table.rotation ?? 0, table.x + w / 2, table.y + h / 2);
  drawTableBody(canvas, table, { w, h, scale: scale ?? 1 }, paint("transparent"), paint(cabinet.seatPlanDrop, TABLE_DROP_RING));
  canvas.restore();
}

/** .seat-plan-drag-ghost: кружечок з ініціалами й ім’я під ним, 80pt завширшки. */
function drawGhost(canvas: SkCanvas, name: string, color: string, fonts: Fonts) {
  const cx = GHOST_WIDTH / 2;
  canvas.drawCircle(cx, GHOST_DOT / 2, GHOST_DOT / 2, paint(color));
  drawCentered(canvas, seatInitials(name), cx, 0, GHOST_DOT, fonts.initials, paint(cabinet.surface));
  const text = truncateText(name, GHOST_WIDTH, width(fonts.name));
  drawCentered(canvas, text, cx, GHOST_DOT + GHOST_GAP, fonts.name.getSize() * NAME_LINE, fonts.name, paint(brand.ink));
}

const styles = StyleSheet.create({
  area: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: cabinet.background,
  },
});
