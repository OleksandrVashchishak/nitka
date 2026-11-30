// Порт apps/web/src/components/ui/select.tsx: замість нативного списку браузера —
// шторка з варіантами, обраний з галочкою (DESIGN-SYSTEM.md, розділ 4).
// Тригер «chip» — як .cabinet-tasks-chip--select у мобільній панелі фільтрів.
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CheckIcon, ChevronDownIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

export type SelectOption<T extends string> = { value: T; label: string };

export type SelectProps<T extends string> = {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Заголовок шторки й підпис для скрінрідера */
  label: string;
  variant?: "chip";
  testID?: string;
};

const CHIP_HEIGHT = 36;
const OPTION_PADDING_V = 14;

export function Select<T extends string>({ value, options, onChange, label, testID }: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: current?.label }}
        testID={testID}
        style={styles.chip}
        onPress={() => setOpen(true)}
      >
        <Text variant="chip" numberOfLines={1} style={styles.chipText}>
          {current?.label ?? ""}
        </Text>
        <ChevronDownIcon size={12} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} testID={testID ? `${testID}-sheet` : undefined}>
        <Text variant="heading" accessibilityRole="header" style={styles.title}>
          {label}
        </Text>
        <View>
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                testID={testID ? `${testID}-${option.value}` : undefined}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => {
                  haptics.selection();
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <Text variant="bodyMedium">{option.label}</Text>
                {selected ? <CheckIcon size={16} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  chip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    height: CHIP_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderWidth: 1,
    borderColor: cabinet.chipBorder,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  chipText: {
    flexShrink: 1,
  },
  title: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: OPTION_PADDING_V,
    paddingHorizontal: spacing.xl,
  },
  optionSelected: {
    backgroundColor: cabinet.surfaceMuted,
  },
});
