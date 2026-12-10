// Поле «Час» (<input type="time"> у вебі): виглядає як TextInput (field-style), час вибирають нативним
// пікером. Android — системний діалог, iOS — барабан у шторці + «Готово» (як DateInput).
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Keyboard, Platform, StyleSheet, View } from "react-native";

import { ClockIcon } from "@/icons/day-plan-icons";
import { formatDayPlanTime, parseDayPlanTime } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { FIELD_HEIGHT, fieldStyles, useFieldBase } from "@/ui/field-style";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const PLACEHOLDER = "00:00";
/** Як size у TextInput: m — 41 (редактор сайту), l — FIELD_HEIGHT. */
const HEIGHTS = { m: 41, l: FIELD_HEIGHT } as const;

type TimeInputProps = {
  label: string;
  /** HH:mm */
  value: string;
  onChange: (value: string) => void;
  size?: keyof typeof HEIGHTS;
  testID?: string;
};

function toDate(value: string) {
  const minutes = parseDayPlanTime(value);
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

export function TimeInput({ label, value, onChange, size = "l", testID }: TimeInputProps) {
  const fieldBase = useFieldBase();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pending, setPending] = useState(() => toDate(value));

  function commit(date: Date) {
    haptics.selection();
    onChange(formatDayPlanTime(date.getHours() * 60 + date.getMinutes()));
  }

  function open() {
    Keyboard.dismiss();
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: toDate(value),
        mode: "time",
        is24Hour: true,
        onValueChange: (_event, date) => commit(date),
      });
      return;
    }
    setPending(toDate(value));
    setSheetOpen(true);
  }

  return (
    <View style={styles.root}>
      <Text variant="label">{label}</Text>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || PLACEHOLDER}`}
        onPress={open}
        style={[fieldBase, styles.control, { height: HEIGHTS[size] }, sheetOpen && fieldStyles.focused]}
      >
        <Text variant="input" color={value ? cabinet.text : cabinet.textSubtle}>
          {value || PLACEHOLDER}
        </Text>
        <ClockIcon />
      </Pressable>

      {Platform.OS === "ios" ? (
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)}>
          <View style={styles.sheet}>
            <DateTimePicker
              value={pending}
              mode="time"
              display="spinner"
              locale="uk-UA"
              themeVariant="light"
              onValueChange={(_event, date) => setPending(date)}
            />
            <Button
              tone="dark"
              fullWidth
              onPress={() => {
                commit(pending);
                setSheetOpen(false);
              }}
            >
              Готово
            </Button>
          </View>
        </Sheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
  // Як TextInput і DateInput: спільна м'яка заливка з field-style.
  control: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  sheet: {
    paddingHorizontal: spacing.x3,
    gap: spacing.xl,
  },
});
