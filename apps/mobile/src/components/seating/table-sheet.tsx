// Картка столу (seating-table-modal.tsx, на мобілці вебу — шторка): прев’ю столу,
// «Зробити довгим / круглим», крісла, «Очистити стіл», «Видалити стіл», поворот;
// внизу одна кнопка «Зберегти». Правки — у чернетці, на план ідуть по «Зберегти».
// Тап по кріслу в прев’ю — «Посадити» поверх картки; посадку чернетка підхоплює.
// Перетягнутий у прев’ю гість пересідає в чернетці (зайняте місце — обмін).
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { TrashIcon } from "@/icons/row-icons";
import { haptics } from "@/lib/haptics";
import { isRoundTable, type PlanTable } from "@/lib/seating-plan";
import {
  TABLE_ROTATIONS,
  addDraftSeat,
  canToggleShape,
  clearDraftSeats,
  mergeSeatChanges,
  removeDraftSeat,
  rotateDraft,
  tableDraftOf,
  toggleDraftShape,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { TablePreview, type PreviewGuest } from "./table-preview";
import { swapDraftSeats } from "./table-preview-layout";

const HIT_SLOP = 12;
const ACTION_PADDING_V = 14;

type Props = {
  /** Стіл плану; null — шторка закрита. */
  table: PlanTable | null;
  guestOf: (key: string) => PreviewGuest | null;
  onClose: () => void;
  onSave: (draft: SeatTableDraft) => void;
  onDelete: (id: string) => void;
  /** Тап по кріслу: чернетка — щоб щойно додане крісло потрапило в план. */
  onSeatPress: (draft: SeatTableDraft, seatId: string) => void;
};

export function TableSheet({ table, guestOf, onClose, onSave, onDelete, onSeatPress }: Props) {
  // Чернетку скидаємо при відкритті / іншому столі; посадку ззовні переносимо в неї.
  // Поки шторка закривається, показуємо останню чернетку.
  const [shown, setShown] = useState(table);
  const [wasOpen, setWasOpen] = useState(table !== null);
  const [draft, setDraft] = useState<SeatTableDraft | null>(table ? tableDraftOf(table) : null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if ((table !== null) !== wasOpen) {
    setWasOpen(table !== null);
    if (table) {
      setShown(table);
      setDraft(tableDraftOf(table));
      setConfirmDelete(false);
    }
  } else if (table && table !== shown) {
    setShown(table);
    setDraft(!shown || shown.id !== table.id || !draft ? tableDraftOf(table) : mergeSeatChanges(draft, shown, table));
  }

  const open = table !== null && draft !== null;
  const filled = draft ? draft.seats.filter((s) => s.guestKey).length : 0;

  function edit(fn: (d: SeatTableDraft) => SeatTableDraft) {
    haptics.selection();
    setDraft((d) => (d ? fn(d) : d));
  }

  return (
    <>
      <Sheet
        open={open}
        onClose={onClose}
        scrollable
        testID="seat-table-sheet"
        footer={
          <Button tone="dark" size="l" fullWidth testID="seat-table-save" onPress={() => draft && onSave(draft)}>
            Зберегти
          </Button>
        }
      >
        {draft ? (
          <View style={styles.content}>
            <View style={styles.head}>
              <Text variant="seatTitle" accessibilityRole="header" style={styles.flex}>
                {draft.label}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
                <CloseIcon />
              </Pressable>
            </View>

            <TablePreview
              draft={draft}
              guestOf={guestOf}
              onSeatPress={(seatId) => onSeatPress(draft, seatId)}
              onSeatMove={(from, to) => edit((d) => swapDraftSeats(d, from, to))}
            />
            <Text variant="caption" color={cabinet.seatMuted} style={styles.hint}>
              Утримайте гостя й перетягніть на інше місце. Двома пальцями — наблизити.
            </Text>

            <View style={styles.actions}>
              <View style={styles.col}>
                {canToggleShape(draft.kind) ? (
                  <Action testID="seat-table-shape" onPress={() => edit(toggleDraftShape)}>
                    {isRoundTable(draft) ? "Зробити довгим" : "Зробити круглим"}
                  </Action>
                ) : null}
                <Action testID="seat-table-add-seat" onPress={() => edit(addDraftSeat)}>
                  Додати крісло
                </Action>
                {filled < draft.seats.length ? (
                  <Action testID="seat-table-remove-seat" onPress={() => edit(removeDraftSeat)}>
                    Забрати крісло
                  </Action>
                ) : null}
                <Action testID="seat-table-clear" onPress={() => edit(clearDraftSeats)}>
                  Очистити стіл
                </Action>
                <Action testID="seat-table-delete" danger onPress={() => setConfirmDelete(true)}>
                  Видалити стіл
                </Action>
              </View>
              <View style={styles.col}>
                {TABLE_ROTATIONS.map((deg) => (
                  <Action key={deg} testID={`seat-table-rotate-${deg}`} onPress={() => edit((d) => rotateDraft(d, deg))}>
                    {`Повернути на ${deg}°`}
                  </Action>
                ))}
              </View>
            </View>
          </View>
        ) : null}
      </Sheet>
      <ConfirmSheet
        open={confirmDelete}
        title="Видалити стіл"
        description={`Ви впевнені, що хочете видалити «${draft?.label ?? ""}»? Гості з цього столу стануть нерозсадженими.`}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          if (draft) onDelete(draft.id);
        }}
      />
    </>
  );
}

type ActionProps = { children: string; danger?: boolean; testID: string; onPress: () => void };

function Action({ children, danger, testID, onPress }: ActionProps) {
  return (
    <Pressable feedback="none"
      accessibilityRole="button"
      testID={testID}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      onPress={onPress}
    >
      {danger ? <TrashIcon size={16} color={cabinet.danger} /> : null}
      <Text variant="bodyMedium" color={danger ? cabinet.danger : cabinet.text} style={styles.flex}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  hint: {
    marginTop: spacing.sm,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xl,
    paddingTop: spacing.md,
  },
  col: {
    flex: 1,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: ACTION_PADDING_V,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanActionLine,
  },
  pressed: {
    opacity: 0.6,
  },
});
