// Поле дати: виглядає як TextInput (l / pill), а дату вибирають нативним пікером
// (DESIGN-SYSTEM.md, розділ 4: «Інпут дати → нативний пікер у шторці»). У вебі — <input type="date">.
// Android: системний діалог календаря. iOS: календар (display="inline") у шторці + «Готово».
// Значення — рядок YYYY-MM-DD, як у вебі; показуємо ДД.ММ.РРРР.
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const CONTROL_HEIGHT = 47; // .fata-text-input__control--l
const LOCALE = "uk-UA";

export type DateInputProps = {
  label?: string;
  /** YYYY-MM-DD або "" */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  testID?: string;
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toIso(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseIso(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

function display(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : "";
}

export function DateInput({ label, value, onChange, placeholder = "дд.мм.рррр", disabled, testID }: DateInputProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pending, setPending] = useState<Date>(() => parseIso(value) ?? new Date());
  const shown = display(value);

  function commit(date: Date) {
    haptics.selection();
    onChange(toIso(date));
  }

  function open() {
    const initial = parseIso(value) ?? new Date();
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: initial,
        mode: "date",
        firstDayOfWeek: 1,
        onValueChange: (_event, date) => commit(date),
      });
      return;
    }
    setPending(initial);
    setSheetOpen(true);
  }

  return (
    <View style={styles.root}>
      {label ? <Text variant="label">{label}</Text> : null}
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label ? `${label}: ${shown || placeholder}` : shown || placeholder}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={open}
        style={[styles.control, disabled && styles.disabled]}
      >
        <Text variant="input" color={shown ? cabinet.text : cabinet.textSubtle}>
          {shown || placeholder}
        </Text>
      </Pressable>

      {Platform.OS === "ios" ? (
        <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)}>
          <View style={styles.sheet}>
            <DateTimePicker
              value={pending}
              mode="date"
              display="inline"
              locale={LOCALE}
              accentColor={brand.wine}
              themeVariant="light"
              onValueChange={(_event, date) => setPending(date)}
            />
            <Button
              tone="dark"
              fullWidth
              testID={testID ? `${testID}-done` : undefined}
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
    borderRadius: radii.x4,
    backgroundColor: cabinet.surface,
  },
  disabled: {
    opacity: 0.6,
  },
  sheet: {
    paddingHorizontal: spacing.x3,
    gap: spacing.xl,
  },
});
