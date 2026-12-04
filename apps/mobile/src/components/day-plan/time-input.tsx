// Поле «Час» (<input type="time"> у вебі): виглядає як TextInput, час вибирають нативним
// пікером. Android — системний діалог, iOS — барабан у шторці + «Готово» (як DateInput).
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Keyboard, Platform, StyleSheet, View } from "react-native";

import { formatDayPlanTime, parseDayPlanTime } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const CONTROL_HEIGHT = 47; // .fata-text-input__control--l

type TimeInputProps = {
  label: string;
  /** HH:mm */
  value: string;
  onChange: (value: string) => void;
  testID?: string;
};

function toDate(value: string) {
  const minutes = parseDayPlanTime(value);
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

export function TimeInput({ label, value, onChange, testID }: TimeInputProps) {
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
        accessibilityLabel={`${label}: ${value}`}
        onPress={open}
        style={styles.control}
      >
        <Text variant="input">{value}</Text>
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
  control: {
    height: CONTROL_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  sheet: {
    paddingHorizontal: spacing.x3,
    gap: spacing.xl,
  },
});
