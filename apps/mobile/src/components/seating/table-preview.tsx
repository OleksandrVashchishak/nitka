// Прев’ю столу в картці (.seat-table-modal-preview на мобілці вебу): сцена з кріслами
// навколо столу, поворот сцени, імена гостей біля крісел. Тап по кріслу — «Посадити».
// Геометрія — спільна з вебом (@/lib/seating-table-edit).
import { useState } from "react";
import { StyleSheet, View } from "react-native";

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
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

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

export type PreviewGuest = { name: string; color: string };

type Props = {
  draft: SeatTableDraft;
  guestOf: (key: string) => PreviewGuest | null;
  onSeatPress: (seatId: string) => void;
};

export function TablePreview({ draft, guestOf, onSeatPress }: Props) {
  const [width, setWidth] = useState(0);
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

  return (
    <View style={styles.preview} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} testID="seat-table-preview">
      <View style={{ width: stageW * fit, height: stageH * fit }}>
        <View
          style={[
            styles.stage,
            {
              width: stageW,
              height: stageH,
              left: (stageW * fit - stageW) / 2,
              top: (stageH * fit - stageH) / 2,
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
                  <View style={nameStyle(side, dir)} pointerEvents="none">
                    <Text variant="seatTableName" style={nameAlign(dir)}>
                      {guest.name}
                    </Text>
                  </View>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={guest ? guest.name : "Порожнє місце"}
                  testID={`seat-table-seat-${index}`}
                  hitSlop={spacing.xs}
                  style={[styles.chip, guest ? { backgroundColor: guest.color } : styles.chipEmpty]}
                  onPress={() => onSeatPress(seat.id)}
                >
                  {guest ? (
                    <Text variant="seatTableChip" color={cabinet.surface}>
                      {seatInitials(guest.name)}
                    </Text>
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>
    </View>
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
function nameStyle(side: ReturnType<typeof previewNameSide>, dir: Dir) {
  if (side === "top" || dir === "top") return [styles.nameAbove, styles.nameH];
  if (dir === "right") return [styles.nameSide, { left: CHIP / 2 + RADIAL_GAP }];
  if (dir === "left") return [styles.nameSide, styles.nameSideLeft, { right: CHIP / 2 + RADIAL_GAP }];
  return [styles.nameBelow, styles.nameH];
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
  nameH: {
    position: "absolute",
    left: -NAME_W / 2,
    width: NAME_W,
    alignItems: "center",
  },
  nameAbove: {
    bottom: CHIP / 2 + NAME_GAP,
  },
  nameBelow: {
    top: CHIP / 2 + NAME_GAP,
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
  center: { textAlign: "center", color: brand.ink },
  left: { textAlign: "left" },
  right: { textAlign: "right" },
});
