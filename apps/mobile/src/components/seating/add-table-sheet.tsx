// «Додати стіл» (seating-add-table-modal.tsx, на мобілці вебу — на весь екран): скільки столів
// і скільки гостей за кожним. На мобілці вебу без «Скасувати» й підказки, кнопка — «Зберегти».
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { CloseIcon } from "@/icons/list-icons";
import type { SeatTableKind } from "@/lib/seat-layout";
import { ADD_TABLE_TITLE, parsePositiveInt } from "@/lib/seating-plan";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

import { digitsOnly } from "./seating-wizard-state";

const HIT_SLOP = 12;
/** autoFocus при монтуванні ловить шторку посеред виїзду: KeyboardAwareScrollView
 * прокручує поля за межі видимого. Фокусуємо, коли шторка вже на місці. */
const FOCUS_DELAY_MS = 450;

type Props = {
  /** Який стіл додаємо; null — шторка закрита. */
  kind: SeatTableKind | null;
  onClose: () => void;
  onAdd: (kind: SeatTableKind, tableCount: number, seatsPerTable: number) => void;
};

export function AddTableSheet({ kind, onClose, onAdd }: Props) {
  // Кожне відкриття — порожні поля; поки шторка закривається, заголовок лишається.
  const [shownKind, setShownKind] = useState(kind);
  const [tableCount, setTableCount] = useState("");
  const [seatsPerTable, setSeatsPerTable] = useState("");
  if (kind && kind !== shownKind) {
    setShownKind(kind);
    setTableCount("");
    setSeatsPerTable("");
  } else if (!kind && (tableCount || seatsPerTable)) {
    setTableCount("");
    setSeatsPerTable("");
  }

  const countRef = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (!kind) return;
    const timer = setTimeout(() => countRef.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [kind]);

  const tables = parsePositiveInt(tableCount);
  const seats = parsePositiveInt(seatsPerTable);
  const title = shownKind ? ADD_TABLE_TITLE[shownKind] : "";

  return (
    <Sheet
      open={kind !== null}
      onClose={onClose}
      fullHeight
      testID="seat-add-table"
      header={
        <View style={styles.head}>
          <Text variant="seatSheetTitle" accessibilityRole="header" style={styles.flex}>
            {title}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
            <CloseIcon />
          </Pressable>
        </View>
      }
      footer={
        <Button
          tone="ink"
          size="l"
          fullWidth
          disabled={tables === null || seats === null}
          testID="seat-add-table-save"
          onPress={() => {
            if (shownKind && tables !== null && seats !== null) onAdd(shownKind, tables, seats);
          }}
        >
          Зберегти
        </Button>
      }
    >
      <KeyboardAwareScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" bottomOffset={spacing.x5}>
        <TextInput
          testID="seat-add-table-count"
          size="m"
          label="Кількість столів"
          placeholder="Наприклад: 10"
          value={tableCount}
          onChangeText={(text) => setTableCount(digitsOnly(text))}
          keyboardType="number-pad"
          returnKeyType="done"
          ref={countRef}
        />
        <TextInput
          testID="seat-add-table-seats"
          size="m"
          label="Кількість гостей за столом"
          placeholder="Наприклад: 10"
          value={seatsPerTable}
          onChangeText={(text) => setSeatsPerTable(digitsOnly(text))}
          keyboardType="number-pad"
          returnKeyType="done"
        />
      </KeyboardAwareScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.lineNeutral,
  },
  body: {
    gap: spacing.xl,
    paddingHorizontal: spacing.x3,
    paddingVertical: spacing.xl,
  },
});
