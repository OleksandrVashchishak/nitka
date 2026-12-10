// Прев’ю столу в картці (.seat-table-modal-preview на мобілці вебу): сцена з кріслами
// навколо столу, поворот сцени, імена гостей біля крісел. Тап по кріслу — «Посадити».
// Двома пальцями прев’ю наближається, наближене зсувається одним; утримати гостя —
// перетягнути на інше крісло. Тісні імена над / під довгим столом — у два ряди.
// Геометрія — спільна з вебом (@/lib/seating-table-edit).
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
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
import { duration, easing } from "@/theme/motion";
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

const PREVIEW_PAD_V = 64;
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
  const fit = availW > 0 ? Math.min(1, availW / Math.max(stageW, stageH)) : 1;
  const seatScale = previewSeatScale(draft.kind, draft.seats.length);
  const filled = draft.seats.filter((s) => s.guestKey).length;
  const total = draft.seats.length;
  const slots = nameSlots(draft, stageW, NAME_W);
  const padV = PREVIEW_PAD_V + (hasSecondRow(slots) ? NAME_ROW * fit : 0);
  const wrapW = stageW * fit;
  const wrapH = stageH * fit;

  // Центри крісел у координатах прев’ю (до зуму) — для перетягування гостя.
  const originX = (box.width - wrapW) / 2;
  const originY = (box.height - wrapH) / 2;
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
  const [zoomed, setZoomed] = useState(false);

  // Зум k ∈ [1, 4] навколо центру прев’ю, зсув (x, y) — у пікселях екрана.
  const k = useSharedValue(1);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const start = useSharedValue({ k: 1, x: 0, y: 0, focalX: 0, focalY: 0 });
  const drag = useSharedValue({ from: -1, hover: -1 });
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: panX.get() }, { translateY: panY.get() }, { scale: k.get() }],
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

  const reset = () => {
    "worklet";
    const config = { duration: duration.base, easing: easing.standard };
    k.set(withTiming(1, config));
    panX.set(withTiming(0, config));
    panY.set(withTiming(0, config));
    scheduleOnRN(setZoomed, false);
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
      if (k.get() <= RESET_THRESHOLD) reset();
      else scheduleOnRN(setZoomed, true);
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

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.preview, { paddingVertical: padV }]}
        onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
        testID="seat-table-preview"
      >
        <Animated.View style={[{ width: wrapW, height: wrapH }, zoomStyle]}>
          <View
            style={[
              styles.stage,
              {
                width: stageW,
                height: stageH,
                left: (wrapW - stageW) / 2,
                top: (wrapH - stageH) / 2,
                transform: [{ rotate: `${draft.rotation}deg` }, { scale: fit }],
              },
            ]}
          >
            {shaped ? (
              <ShapeSilhouette kind={draft.kind} />
            ) : (
              <View
                style={[
                  styles.body,
                  round ? styles.bodyRound : styles.bodyLong,
                  !round && stage.grown && { width: GROWN_LONG_BODY },
                  round && draft.rotation ? { transform: [{ rotate: `${-draft.rotation}deg` }] } : null,
                ]}
              >
                <Text variant="seatTableLabel" numberOfLines={1} style={styles.center}>
                  {draft.label}
                </Text>
                <Text variant="seatTableCount" color={cabinet.seatMuted}>
                  {filled}/{total}
                </Text>
              </View>
            )}

            {draft.seats.map((seat, index) => {
              const guest = seat.guestKey ? guestOf(seat.guestKey) : null;
              const at = previewSeatPosition(draft.kind, index, total, draft.shape);
              const side = previewNameSide(draft.kind, index, total, draft.shape);
              const dir = side === "radial" ? previewRadialDir(index, total, draft.rotation) : null;
              const slot = slots[index] ?? { row: 0, width: NAME_W };
              const lifted = index === dragFrom;
              return (
                <View
                  key={seat.id}
                  style={[
                    styles.anchor,
                    {
                      left: (at.left / 100) * stageW,
                      top: (at.top / 100) * stageH,
                      transform: [{ rotate: `${-draft.rotation}deg` }, { scale: seatScale }],
                    },
                  ]}
                >
                  {guest ? (
                    <View style={[nameStyle(side, dir, slot), lifted && styles.faded]} pointerEvents="none">
                      <Text variant="seatTableName" numberOfLines={2} style={nameAlign(dir)}>
                        {guest.name}
                      </Text>
                    </View>
                  ) : null}
                  {index === dropAt ? <View style={styles.dropRing} pointerEvents="none" /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={guest ? guest.name : "Порожнє місце"}
                    accessibilityHint={guest ? "Утримайте й перетягніть на інше місце" : undefined}
                    testID={`seat-table-seat-${index}`}
                    hitSlop={spacing.xs}
                    style={[
                      styles.chip,
                      guest && !lifted ? { backgroundColor: guest.color } : styles.chipEmpty,
                    ]}
                    onPress={() => onSeatPress(seat.id)}
                  >
                    {guest && !lifted ? (
                      <Text variant="seatTableChip" color={cabinet.surface}>
                        {seatInitials(guest.name)}
                      </Text>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        </Animated.View>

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

function ShapeSilhouette({ kind }: { kind: SeatTableDraft["kind"] }) {
  if (kind === "t-shape") {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={[styles.bar, styles.tTop]} />
        <View style={[styles.bar, styles.tStem]} />
      </View>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.bar, styles.pTop]} />
      <View style={[styles.bar, styles.pLeg, styles.pLeft]} />
      <View style={[styles.bar, styles.pLeg, styles.pRight]} />
    </View>
  );
}

type Dir = ReturnType<typeof previewRadialDir> | null;

/** Де ім’я відносно крісла: над / під ним, а біля круглого стола — з того боку, куди дивиться місце. */
function nameStyle(side: ReturnType<typeof previewNameSide>, dir: Dir, slot: NameSlot) {
  if (dir === "right") return [styles.nameSide, { left: CHIP / 2 + RADIAL_GAP }];
  if (dir === "left") return [styles.nameSide, styles.nameSideLeft, { right: CHIP / 2 + RADIAL_GAP }];
  const gap = CHIP / 2 + NAME_GAP + slot.row * NAME_ROW;
  const h = { position: "absolute" as const, left: -slot.width / 2, width: slot.width, alignItems: "center" as const };
  if (side === "top" || dir === "top") return [h, { bottom: gap }];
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
  stage: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderWidth: BODY_STROKE,
    borderColor: cabinet.seatPlanTableStroke,
    backgroundColor: cabinet.surface,
  },
  bodyRound: {
    width: ROUND_BODY,
    height: ROUND_BODY,
    borderRadius: ROUND_BODY / 2,
  },
  bodyLong: {
    ...LONG_BODY,
    borderRadius: radii.md,
  },
  bar: {
    position: "absolute",
    borderWidth: BODY_STROKE,
    borderColor: cabinet.seatPlanTableStroke,
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  tTop: {
    top: 0,
    left: 0,
    right: 0,
    height: SHAPE_BAR,
  },
  tStem: {
    top: SHAPE_OVERLAP,
    bottom: 0,
    left: "50%",
    width: SHAPE_BAR,
    marginLeft: -SHAPE_BAR / 2,
  },
  pTop: {
    top: 0,
    left: SHAPE_OVERLAP,
    right: SHAPE_OVERLAP,
    height: SHAPE_BAR,
  },
  pLeg: {
    top: 0,
    bottom: 0,
    width: SHAPE_BAR,
  },
  pLeft: { left: 0 },
  pRight: { right: 0 },
  // Точка місця: нульовий розмір, крісло й ім’я відкладаються від неї.
  anchor: {
    position: "absolute",
    width: 0,
    height: 0,
    zIndex: 2,
  },
  chip: {
    position: "absolute",
    left: -CHIP / 2,
    top: -CHIP / 2,
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  chipEmpty: {
    borderWidth: BODY_STROKE,
    borderStyle: "dashed",
    borderColor: cabinet.seatPlanSeatDash,
    backgroundColor: cabinet.surface,
  },
  nameSide: {
    position: "absolute",
    top: -NAME_BOX / 2,
    height: NAME_BOX,
    width: NAME_W,
    justifyContent: "center",
  },
  nameSideLeft: {
    alignItems: "flex-end",
  },
  faded: { opacity: 0.3 },
  dropRing: {
    position: "absolute",
    left: -CHIP / 2 - DROP_RING,
    top: -CHIP / 2 - DROP_RING,
    width: CHIP + DROP_RING * 2,
    height: CHIP + DROP_RING * 2,
    borderRadius: CHIP / 2 + DROP_RING,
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
