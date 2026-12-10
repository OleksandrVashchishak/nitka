// Картка столу (seating-table-modal.tsx, на мобілці вебу — шторка): назва (тап — перейменувати),
// прев’ю столу, степери «Крісла» і «Поворот», «Зробити довгим / круглим», «Очистити стіл»,
// «Видалити стіл». Кожна правка одразу йде в план (авто-збереження), без «Зберегти»:
// так змах шторки вниз нічого не губить. Очищення й видалення — з «Скасувати» в тості.
// Тап по кріслу в прев’ю — гість або «Посадити»; перетягнутий гість пересідає (зайняте — обмін).
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { TrashIcon } from "@/icons/row-icons";
import { RotateIcon, StepMinusIcon, StepPlusIcon } from "@/icons/seating-icons";
import { haptics } from "@/lib/haptics";
import { isRoundTable, type PlanTable } from "@/lib/seating-plan";
import {
  addDraftSeat,
  canToggleShape,
  clearDraftSeats,
  removeDraftSeat,
  rotateDraft,
  tableDraftOf,
  toggleDraftShape,
  type SeatTableDraft,
} from "@/lib/seating-table-edit";
import { brand, cabinet, radii, spacing } from "@/theme";
import { typography } from "@/theme/typography";
import { Pressable } from "@/ui/pressable";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

import { TablePreview, type PreviewGuest } from "./table-preview";
import { swapDraftSeats } from "./table-preview-layout";

const HIT_SLOP = 12;
const ROW_PADDING_V = 7;
const STEP_BUTTON = 36;
const STEP_VALUE_MIN = 40;
const ROTATE_STEP = 45; // 45° / 90°: ряди лишаються рівними, імена читаються
const LABEL_MAX = 40;

type Props = {
  /** Стіл плану; null — шторка закрита. */
  table: PlanTable | null;
  guestOf: (key: string) => PreviewGuest | null;
  onClose: () => void;
  /** Правка столу — одразу в план; з `undo` — тост «… · Скасувати». */
  onChange: (draft: SeatTableDraft, undo?: string) => void;
  onDelete: (table: PlanTable) => void;
  onSeatPress: (tableId: string, seatId: string) => void;
};

export function TableSheet({ table, guestOf, onClose, onChange, onDelete, onSeatPress }: Props) {
  // Поки шторка закривається, показуємо останній стіл.
  const [shown, setShown] = useState(table);
  if (table && table !== shown) setShown(table);

  const draft = shown ? tableDraftOf(shown) : null;
  const filled = draft ? draft.seats.filter((s) => s.guestKey).length : 0;

  function edit(fn: (d: SeatTableDraft) => SeatTableDraft, undo?: string) {
    if (!draft) return;
    haptics.selection();
    onChange(fn(draft), undo);
  }

  return (
    <Sheet open={table !== null} onClose={onClose} scrollable testID="seat-table-sheet">
      {draft && shown ? (
        <View style={styles.content}>
          <View style={styles.head}>
            {/* key: інший стіл — поле з його назвою */}
            <TableName key={draft.id} label={draft.label} onRename={(label) => edit((d) => ({ ...d, label }))} />
            <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
              <CloseIcon />
            </Pressable>
          </View>

          <TablePreview
            draft={draft}
            guestOf={guestOf}
            onSeatPress={(seatId) => onSeatPress(draft.id, seatId)}
            onSeatMove={(from, to) => edit((d) => swapDraftSeats(d, from, to))}
          />
          <Text variant="caption" color={cabinet.seatMuted} style={styles.hint}>
            Утримайте гостя й перетягніть на інше місце. Двома пальцями — наблизити.
          </Text>

          <StepRow
            label="Крісла"
            value={`${draft.seats.length}`}
            testID="seat-table-seats"
            minus={{
              label: "Забрати крісло",
              icon: <StepMinusIcon />,
              disabled: filled >= draft.seats.length,
              onPress: () => edit(removeDraftSeat),
            }}
            plus={{ label: "Додати крісло", icon: <StepPlusIcon />, onPress: () => edit(addDraftSeat) }}
          />
          <StepRow
            label="Поворот"
            value={`${draft.rotation}°`}
            testID="seat-table-rotate"
            minus={{
              label: `Повернути на ${ROTATE_STEP}° проти годинникової стрілки`,
              icon: <RotateIcon clockwise={false} />,
              onPress: () => edit((d) => rotateDraft(d, -ROTATE_STEP)),
            }}
            plus={{
              label: `Повернути на ${ROTATE_STEP}° за годинниковою стрілкою`,
              icon: <RotateIcon />,
              onPress: () => edit((d) => rotateDraft(d, ROTATE_STEP)),
            }}
          />

          {canToggleShape(draft.kind) ? (
            <Action testID="seat-table-shape" onPress={() => edit(toggleDraftShape)}>
              {isRoundTable(draft) ? "Зробити довгим" : "Зробити круглим"}
            </Action>
          ) : null}
          {filled > 0 ? (
            <Action testID="seat-table-clear" onPress={() => edit(clearDraftSeats, `${draft.label}: усі без місця`)}>
              Очистити стіл
            </Action>
          ) : null}
          <Action testID="seat-table-delete" danger onPress={() => onDelete(shown)}>
            Видалити стіл
          </Action>
        </View>
      ) : null}
    </Sheet>
  );
}

/** Назва столу: виглядає як заголовок, тап — редагування; порожню не зберігаємо. */
function TableName({ label, onRename }: { label: string; onRename: (label: string) => void }) {
  const [value, setValue] = useState(label);
  // Шторку закрили з відкритою клавіатурою — onEndEditing може не прийти, тож зберігаємо й тоді.
  const latest = useRef({ value, label, onRename });
  useEffect(() => {
    latest.current = { value, label, onRename };
  });
  useEffect(
    () => () => {
      const { value: typed, label: was, onRename: rename } = latest.current;
      const next = typed.trim();
      if (next && next !== was) rename(next);
    },
    [],
  );
  function commit() {
    const next = value.trim();
    if (!next) setValue(label);
    else if (next !== label) onRename(next);
  }
  return (
    <TextInput
      value={value}
      onChangeText={setValue}
      onEndEditing={commit}
      maxLength={LABEL_MAX}
      returnKeyType="done"
      selectTextOnFocus
      accessibilityLabel="Назва столу"
      accessibilityHint="Торкніться, щоб перейменувати"
      testID="seat-table-name"
      style={styles.name}
    />
  );
}

type StepButton = { label: string; icon: ReactNode; disabled?: boolean; onPress: () => void };

type StepRowProps = { label: string; value: string; minus: StepButton; plus: StepButton; testID: string };

function StepRow({ label, value, minus, plus, testID }: StepRowProps) {
  return (
    <View style={styles.row} testID={testID}>
      <Text variant="bodyMedium" style={styles.flex}>
        {label}
      </Text>
      <View style={styles.stepper}>
        <StepIconButton {...minus} testID={`${testID}-minus`} />
        <Text variant="bodyMedium" style={styles.stepValue}>
          {value}
        </Text>
        <StepIconButton {...plus} testID={`${testID}-plus`} />
      </View>
    </View>
  );
}

function StepIconButton({ label, icon, disabled, onPress, testID }: StepButton & { testID: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      hitSlop={spacing.xs}
      testID={testID}
      style={[styles.stepButton, disabled && styles.disabled]}
      onPress={onPress}
    >
      {icon}
    </Pressable>
  );
}

type ActionProps = { children: string; danger?: boolean; testID: string; onPress: () => void };

function Action({ children, danger, testID, onPress }: ActionProps) {
  return (
    <Pressable
      feedback="none"
      accessibilityRole="button"
      testID={testID}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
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
  name: {
    ...typography.seatTitle,
    flex: 1,
    padding: 0,
    color: brand.ink,
  },
  hint: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: STEP_BUTTON + ROW_PADDING_V * 2,
    paddingVertical: ROW_PADDING_V,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanActionLine,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  stepButton: {
    width: STEP_BUTTON,
    height: STEP_BUTTON,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.seatPlanPreview,
  },
  stepValue: {
    minWidth: STEP_VALUE_MIN,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.6,
  },
});
