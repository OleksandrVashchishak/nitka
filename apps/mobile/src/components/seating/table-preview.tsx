// Прев’ю столу в картці (.seat-table-modal-preview на мобілці вебу): сцена з кріслами
// навколо столу, поворот сцени, імена гостей біля крісел. Тап по кріслу — «Посадити».
// Двома пальцями прев’ю наближається, наближене зсувається одним; утримати гостя —
// перетягнути на інше крісло. Тісні імена над / під довгим столом — у два ряди;
// стіл, повернутий стовпчиком, — імена збоку від крісел.
// Геометрія — спільна з вебом (@/lib/seating-table-edit).
import { useLayoutEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { haptics } from "@/lib/haptics";

import { isRoundTable, seatInitials } from "@/lib/seating-plan";
import {
  isShapedKind,
  previewNameSide,
  previewRadialDir,
  previewSeatPosition,
  previewSeatScale,
  previewStage,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";
import { brand, cabinet, radii, spacing } from "@/theme";
import { typography } from "@/theme/typography";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import {
  clampPreviewPan,
  clampPreviewZoom,
  hasSecondRow,
  nameSlots,
  nearestSeat,
  seatPoint,
  unzoom,
  zoomPanAround,
  type NameSlot,
} from "./table-preview-layout";

const PREVIEW_PAD_V = 72;
/** Робоче поле не менше за це — є де наблизити й перетягувати. */
const PREVIEW_MIN_H = 340;
const PREVIEW_PAD_H = 8;
/** Запас під чіпи й імена, що виступають за сцену (як у вебі). */
const NAME_BLEED = 48;
const ROUND_STAGE = 190; // .seat-table-modal-stage на мобілці
const ROUND_BODY = 96;
const LONG_BODY = { width: 200, height: 44 };
const GROWN_LONG_BODY = "72%";
const CHIP = 32;
const NAME_W = 76;
const NAME_GAP = 4;
const RADIAL_GAP = 6;
const NAME_BOX = 100; // висота коробки, в якій ім’я центрується по вертикалі
const SHAPE_BAR = 40;
const SHAPE_OVERLAP = 32;
const BODY_STROKE = 1.5;
/** Дальній ряд імен — на висоту двох рядків тексту нижче / вище ближнього. */
const NAME_ROW = 34;
/** Зона дотику крісла на екрані — не менша за палець. */
const SEAT_TOUCH = 36;
const LONG_PRESS = 250;
const RESET_THRESHOLD = 1.05;
const GHOST = 40;
const GHOST_LIFT = 28;
const DROP_RING = 3;

export type PreviewGuest = { name: string; color: string };

type Props = {
  draft: SeatTableDraft;
  guestOf: (key: string) => PreviewGuest | null;
  onSeatPress: (seatId: string) => void;
  /** Гостя перетягнули з крісла на крісло (зайняте — міняються місцями). */
  onSeatMove: (fromSeatId: string, toSeatId: string) => void;
};

export function TablePreview({ draft, guestOf, onSeatPress, onSeatMove }: Props) {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const width = box.width;
  const availW = width > 0 ? Math.max(width - PREVIEW_PAD_H * 2 - NAME_BLEED, 120) : 0;
  const round = isRoundTable(draft);
  const shaped = isShapedKind(draft.kind);
  const stage = previewStage(draft, availW);
  // На мобілці вебу круглий стіл без росту — 190px (CSS), решта — з розрахунку.
  const stageW = round && !stage.grown ? ROUND_STAGE : stage.width;
  const stageH = round && !stage.grown ? ROUND_STAGE : stage.height;
  // Місце під сцену — рамка повернутого стола: стовпчик на 90° отримує всю свою висоту.
  const rad = (draft.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const frameW = stageW * cos + stageH * sin;
  const frameH = stageW * sin + stageH * cos;
  const fit = availW > 0 ? Math.min(1, availW / Math.max(stageW, stageH, frameW)) : 1;
  const seatScale = previewSeatScale(draft.kind, draft.seats.length);
  const filled = draft.seats.filter((s) => s.guestKey).length;
  const total = draft.seats.length;
  const slots = nameSlots(draft, stageW, NAME_W);
  const padV = PREVIEW_PAD_V + (hasSecondRow(slots) ? NAME_ROW * fit : 0);
  const wrapW = frameW * fit;
  const wrapH = frameH * fit;

  // Центри крісел у координатах прев’ю (до зуму) — для перетягування гостя. Сцена по центру прев’ю.
  const originX = (box.width - stageW * fit) / 2;
  const originY = (box.height - stageH * fit) / 2;
  const points = draft.seats.map((_, index) => {
    const p = seatPoint(previewSeatPosition(draft.kind, index, total, draft.shape), {
      width: stageW,
      height: stageH,
      fit,
      rotation: draft.rotation,
    });
    return { x: originX + p.x, y: originY + p.y };
  });
  const guestAt = draft.seats.map((s) => Boolean(s.guestKey));
  const touchRadius = Math.max((CHIP / 2) * fit * seatScale, SEAT_TOUCH / 2);

  const [dragFrom, setDragFrom] = useState(-1);
  const [dropAt, setDropAt] = useState(-1);
  // Зум, у якому сцена справді намальована: розтягнутий transform-ом текст на iOS розмитий,
  // тому під час щипка — transform, а після нього сцена перемальовується в новому розмірі.
  const [drawnZoom, setDrawnZoom] = useState(1);
  const zoomed = drawnZoom > 1;
  const u = fit * drawnZoom; // одиниця сцени → точки екрана
  const c = u * seatScale; // те саме для крісла й імені

  // Зум k ∈ [1, 4] навколо центру прев’ю, зсув (x, y) — у пікселях екрана.
  const k = useSharedValue(1);
  const drawnK = useSharedValue(1);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const start = useSharedValue({ k: 1, x: 0, y: 0, focalX: 0, focalY: 0 });
  const drag = useSharedValue({ from: -1, hover: -1 });
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);

  useLayoutEffect(() => {
    drawnK.set(drawnZoom);
  }, [drawnK, drawnZoom]);

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.get() }, { translateY: panY.get() }, { scale: k.get() / drawnK.get() }],
  }));
  const ghostStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: ghostX.get() - GHOST / 2 }, { translateY: ghostY.get() - GHOST / 2 - GHOST_LIFT }],
  }));

  const cx = box.width / 2;
  const cy = box.height / 2;

  const clampTo = (nextK: number, x: number, y: number) => {
    "worklet";
    k.set(nextK);
    panX.set(clampPreviewPan(x, box.width, nextK));
    panY.set(clampPreviewPan(y, box.height, nextK));
  };

  const seatAt = (x: number, y: number) => {
    "worklet";
    const kk = k.get();
    const ux = unzoom(x, cx, panX.get(), kk);
    const uy = unzoom(y, cy, panY.get(), kk);
    return nearestSeat(points, ux, uy, Math.max(touchRadius, SEAT_TOUCH / 2 / kk));
  };

  const pinch = usePinchGesture({
    onActivate: (e) => {
      start.set({ k: k.get(), x: panX.get(), y: panY.get(), focalX: e.focalX, focalY: e.focalY });
    },
    onUpdate: (e) => {
      const from = start.get();
      const nextK = clampPreviewZoom(from.k * e.scale);
      // Рух пальців під час щипка теж зсуває прев’ю.
      const x = zoomPanAround(from.focalX, cx, from.x, from.k, nextK) + e.focalX - from.focalX;
      const y = zoomPanAround(from.focalY, cy, from.y, from.k, nextK) + e.focalY - from.focalY;
      clampTo(nextK, x, y);
    },
    onDeactivate: () => {
      // Майже без зуму — назад до вписаного вигляду.
      if (k.get() <= RESET_THRESHOLD) clampTo(1, 0, 0);
      scheduleOnRN(setDrawnZoom, k.get());
    },
  });

  // Наближене прев’ю зсувається одним пальцем; не наближене — палець гортає шторку.
  const viewPan = usePanGesture({
    enabled: zoomed,
    maxPointers: 1,
    onActivate: () => {
      start.set({ ...start.get(), x: panX.get(), y: panY.get() });
    },
    onUpdate: (e) => {
      const from = start.get();
      clampTo(k.get(), from.x + e.translationX, from.y + e.translationY);
    },
  });

  // Утримати гостя — і перетягнути на інше крісло (зайняте — гості міняються місцями).
  const guestDrag = usePanGesture({
    maxPointers: 1,
    activateAfterLongPress: LONG_PRESS,
    onBegin: (e) => {
      const i = seatAt(e.x, e.y);
      drag.set({ from: i >= 0 && guestAt[i] ? i : -1, hover: -1 });
    },
    onActivate: (e) => {
      const d = drag.get();
      if (d.from < 0) return;
      ghostX.set(e.x);
      ghostY.set(e.y);
      scheduleOnRN(beginDrag, d.from);
    },
    onUpdate: (e) => {
      const d = drag.get();
      if (d.from < 0) return;
      ghostX.set(e.x);
      ghostY.set(e.y);
      const i = seatAt(e.x, e.y);
      const hover = i === d.from ? -1 : i;
      if (hover !== d.hover) {
        drag.set({ ...d, hover });
        scheduleOnRN(setDropAt, hover);
      }
    },
    onDeactivate: (e) => {
      const d = drag.get();
      drag.set({ from: -1, hover: -1 });
      if (d.from < 0) return;
      scheduleOnRN(endDrag, d.from, e.canceled ? -1 : d.hover);
    },
  });

  const gesture = useSimultaneousGestures(pinch, useCompetingGestures(guestDrag, viewPan));

  function beginDrag(from: number) {
    haptics.drag();
    setDragFrom(from);
    setDropAt(-1);
  }

  function endDrag(from: number, to: number) {
    setDragFrom(-1);
    setDropAt(-1);
    const fromSeat = draft.seats[from];
    const toSeat = to >= 0 ? draft.seats[to] : undefined;
    if (fromSeat && toSeat) onSeatMove(fromSeat.id, toSeat.id);
  }

  const dragged = dragFrom >= 0 ? draft.seats[dragFrom] : undefined;
  const draggedGuest = dragged?.guestKey ? guestOf(dragged.guestKey) : null;
  const stroke = Math.max(1, BODY_STROKE * u);
  const sceneW = stageW * u;
  const sceneH = stageH * u;

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.preview, { paddingVertical: padV, minHeight: PREVIEW_MIN_H }]}
        onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        testID="seat-table-preview"
      >
        {/* Місце сцени у вписаному вигляді; сама сцена — поверх, у намальованому зумі. */}
        <View style={{ width: wrapW, height: wrapH }}>
          <Animated.View
            style={[
              styles.scene,
              { width: sceneW, height: sceneH, left: (wrapW - sceneW) / 2, top: (wrapH - sceneH) / 2 },
              zoomStyle,
            ]}
          >
            <View style={[StyleSheet.absoluteFill, { transform: [{ rotate: `${draft.rotation}deg` }] }]}>
              {shaped ? (
                <ShapeSilhouette kind={draft.kind} u={u} stroke={stroke} />
              ) : (
                <View style={[StyleSheet.absoluteFill, styles.centerContent]}>
                  <View
                    style={[
                      styles.body,
                      {
                        borderWidth: stroke,
                        gap: spacing.xs * u,
                        paddingHorizontal: spacing.sm * u,
                      },
                      round
                        ? { width: ROUND_BODY * u, height: ROUND_BODY * u, borderRadius: (ROUND_BODY / 2) * u }
                        : {
                            width: stage.grown ? GROWN_LONG_BODY : LONG_BODY.width * u,
                            height: LONG_BODY.height * u,
                            borderRadius: radii.md * u,
                          },
                      round && draft.rotation ? { transform: [{ rotate: `${-draft.rotation}deg` }] } : null,
                    ]}
                  >
                    <Text variant="seatTableLabel" numberOfLines={1} style={[styles.center, sized("seatTableLabel", u)]}>
                      {draft.label}
                    </Text>
                    <Text variant="seatTableCount" color={cabinet.seatMuted} style={sized("seatTableCount", u)}>
                      {filled}/{total}
                    </Text>
                  </View>
                </View>
              )}

              {draft.seats.map((seat, index) => {
                const guest = seat.guestKey ? guestOf(seat.guestKey) : null;
                const at = previewSeatPosition(draft.kind, index, total, draft.shape);
                const side = previewNameSide(draft.kind, index, total, draft.shape);
                const dir =
                  side === "radial" ? previewRadialDir(index, total, draft.rotation) : rowDir(side, draft.rotation);
                const slot = slots[index] ?? { row: 0, width: NAME_W };
                const lifted = index === dragFrom;
                const chip = CHIP * c;
                return (
                  <View
                    key={seat.id}
                    style={[
                      styles.anchor,
                      {
                        left: (at.left / 100) * sceneW,
                        top: (at.top / 100) * sceneH,
                        transform: [{ rotate: `${-draft.rotation}deg` }],
                      },
                    ]}
                  >
                    {guest ? (
                      <View style={[nameStyle(side, dir, slot, c), lifted && styles.faded]} pointerEvents="none">
                        <Text
                          variant="seatTableName"
                          numberOfLines={2}
                          style={[nameAlign(dir), sized("seatTableName", c)]}
                        >
                          {guest.name}
                        </Text>
                      </View>
                    ) : null}
                    {index === dropAt ? (
                      <View
                        style={[
                          styles.dropRing,
                          {
                            left: -chip / 2 - DROP_RING,
                            top: -chip / 2 - DROP_RING,
                            width: chip + DROP_RING * 2,
                            height: chip + DROP_RING * 2,
                            borderRadius: chip / 2 + DROP_RING,
                          },
                        ]}
                        pointerEvents="none"
                      />
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={guest ? guest.name : "Порожнє місце"}
                      accessibilityHint={guest ? "Утримайте й перетягніть на інше місце" : undefined}
                      testID={`seat-table-seat-${index}`}
                      hitSlop={spacing.xs}
                      style={[
                        styles.chip,
                        { left: -chip / 2, top: -chip / 2, width: chip, height: chip, borderRadius: chip / 2 },
                        guest && !lifted
                          ? { backgroundColor: guest.color }
                          : [styles.chipEmpty, { borderWidth: Math.max(1, BODY_STROKE * c) }],
                      ]}
                      onPress={() => onSeatPress(seat.id)}
                    >
                      {guest && !lifted ? (
                        <Text variant="seatTableChip" color={cabinet.surface} style={sized("seatTableChip", c)}>
                          {seatInitials(guest.name)}
                        </Text>
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </View>

        {draggedGuest ? (
          <Animated.View
            style={[styles.ghost, { backgroundColor: draggedGuest.color }, ghostStyle]}
            pointerEvents="none"
          >
            <Text variant="seatTableChip" color={cabinet.surface}>
              {seatInitials(draggedGuest.name)}
            </Text>
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** Розмір шрифту варіанта, помножений на масштаб сцени (без transform — текст лишається чітким). */
function sized(variant: "seatTableLabel" | "seatTableCount" | "seatTableName" | "seatTableChip", scale: number) {
  const t = typography[variant];
  return { fontSize: t.fontSize * scale, lineHeight: t.lineHeight * scale };
}

function ShapeSilhouette({ kind, u, stroke }: { kind: SeatTableDraft["kind"]; u: number; stroke: number }) {
  const bar = SHAPE_BAR * u;
  const overlap = SHAPE_OVERLAP * u;
  const barStyle = [styles.bar, { borderWidth: stroke, borderRadius: radii.md * u }];
  if (kind === "t-shape") {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[barStyle, { top: 0, left: 0, right: 0, height: bar }]} />
        <View style={[barStyle, { top: overlap, bottom: 0, left: "50%", width: bar, marginLeft: -bar / 2 }]} />
      </View>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[barStyle, { top: 0, left: overlap, right: overlap, height: bar }]} />
      <View style={[barStyle, { top: 0, bottom: 0, width: bar, left: 0 }]} />
      <View style={[barStyle, { top: 0, bottom: 0, width: bar, right: 0 }]} />
    </View>
  );
}

type Dir = ReturnType<typeof previewRadialDir> | null;

/**
 * Ряд довгого стола, повернутого на будь-який кут: ім’я — з того боку, куди місце дивиться
 * на екрані. Стовпчик (близько 90°) — ім’я збоку, як біля круглого стола; рядок — над / під.
 */
function rowDir(side: ReturnType<typeof previewNameSide>, rotation: number): Dir {
  const rad = (rotation * Math.PI) / 180;
  const out = side === "top" ? -1 : 1; // назовні від стола в його власних осях: (0, out)
  const x = -Math.sin(rad) * out;
  const y = Math.cos(rad) * out;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? "right" : "left";
  return y < 0 ? "top" : "bottom";
}

/** Де ім’я відносно крісла: над / під ним, а біля круглого стола — з того боку, куди дивиться місце. */
function nameStyle(side: ReturnType<typeof previewNameSide>, dir: Dir, slot: NameSlot, c: number) {
  const box = { position: "absolute" as const, top: (-NAME_BOX / 2) * c, height: NAME_BOX * c, width: NAME_W * c };
  if (dir === "right") return [styles.nameSide, box, { left: (CHIP / 2 + RADIAL_GAP) * c }];
  if (dir === "left") return [styles.nameSide, styles.nameSideLeft, box, { right: (CHIP / 2 + RADIAL_GAP) * c }];
  const gap = (CHIP / 2 + NAME_GAP + slot.row * NAME_ROW) * c;
  const h = {
    position: "absolute" as const,
    left: (-slot.width / 2) * c,
    width: slot.width * c,
    alignItems: "center" as const,
  };
  if (dir ? dir === "top" : side === "top") return [h, { bottom: gap }];
  return [h, { top: gap }];
}

function nameAlign(dir: Dir) {
  if (dir === "right") return styles.left;
  if (dir === "left") return styles.right;
  return styles.center;
}

const styles = StyleSheet.create({
  preview: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: PREVIEW_PAD_V,
    paddingHorizontal: PREVIEW_PAD_H,
    backgroundColor: cabinet.seatPlanPreview,
    overflow: "hidden",
  },
  scene: {
    position: "absolute",
  },
  centerContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: cabinet.seatPlanTableStroke,
    backgroundColor: cabinet.surface,
  },
  bar: {
    position: "absolute",
    borderColor: cabinet.seatPlanTableStroke,
    backgroundColor: cabinet.surface,
  },
  // Точка місця: нульовий розмір, крісло й ім’я відкладаються від неї.
  anchor: {
    position: "absolute",
    width: 0,
    height: 0,
    zIndex: 2,
  },
  chip: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  chipEmpty: {
    borderStyle: "dashed",
    borderColor: cabinet.seatPlanSeatDash,
    backgroundColor: cabinet.surface,
  },
  nameSide: {
    justifyContent: "center",
  },
  nameSideLeft: {
    alignItems: "flex-end",
  },
  faded: { opacity: 0.3 },
  dropRing: {
    position: "absolute",
    borderWidth: 2,
    borderColor: brand.ink,
  },
  ghost: {
    position: "absolute",
    left: 0,
    top: 0,
    width: GHOST,
    height: GHOST,
    borderRadius: GHOST / 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  center: { textAlign: "center", color: brand.ink },
  left: { textAlign: "left" },
  right: { textAlign: "right" },
});
