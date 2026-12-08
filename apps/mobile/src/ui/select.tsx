// Порт apps/web/src/components/ui/select.tsx: замість нативного списку браузера —
// шторка з варіантами, обраний з галочкою (DESIGN-SYSTEM.md, розділ 4).
// variant "chip" — тригер як .cabinet-tasks-chip--select (мобільна панель фільтрів);
// variant "field" — як поле форми l (.fata-select: 47px, рамка #ebe5d4) з підписом;
// variant "outline" — чіп валюти в шапці Бюджету (40px, темна рамка).
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { CheckIcon, ChevronDownIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

export type SelectOption<T extends string> = { value: T; label: string };

export type SelectProps<T extends string> = {
  value: T | "";
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Заголовок шторки й підпис для скрінрідера */
  label: string;
  variant?: "chip" | "field" | "outline";
  /** Підпис над полем (variant "field"); за замовчуванням не показується */
  fieldLabel?: string;
  /** Текст, коли нічого не обрано (напр. «Обрати сторону») */
  placeholder?: string;
  /** Іконка перед значенням (статус RSVP) */
  startAdornment?: ReactNode;
  /** Колір тексту значення (статус RSVP) */
  valueColor?: string;
  testID?: string;
  /** Перед відкриттям шторки (напр. сховати клавіатуру у формі) */
  onOpen?: () => void;
  /** Варіантів більше, ніж влазить на екран: список у шторці прокручується */
  scrollable?: boolean;
};

const CHIP_HEIGHT = 36;
const FIELD_HEIGHT = 47; // .fata-text-input__control--l / .fata-select
const OPTION_PADDING_V = 14;
const OUTLINE_HEIGHT = 40; // .cabinet-budget-currency-chip
const OUTLINE_BORDER = 1.5;

export function Select<T extends string>({
  value,
  options,
  onChange,
  label,
  variant = "chip",
  fieldLabel,
  placeholder,
  startAdornment,
  valueColor,
  testID,
  onOpen,
  scrollable,
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  const shown = current?.label ?? placeholder ?? "";
  const field = variant === "field";

  const trigger = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={{ text: shown }}
      testID={testID}
      style={field ? styles.field : [styles.chip, variant === "outline" && styles.outline]}
      onPress={() => {
        onOpen?.();
        setOpen(true);
      }}
    >
      <View style={styles.value}>
        {startAdornment}
        <Text
          variant={field ? "input" : "selectChip"}
          numberOfLines={1}
          color={current ? (valueColor ?? cabinet.text) : cabinet.textSubtle}
          style={styles.valueText}
        >
          {shown}
        </Text>
      </View>
      <ChevronDownIcon size={field ? 16 : 12} />
    </Pressable>
  );

  return (
    <>
      {field && fieldLabel ? (
        <View style={styles.labeled}>
          <Text variant="label">{fieldLabel}</Text>
          {trigger}
        </View>
      ) : (
        trigger
      )}
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        scrollable={scrollable}
        testID={testID ? `${testID}-sheet` : undefined}
      >
        <Text variant="heading" accessibilityRole="header" style={styles.title}>
          {label}
        </Text>
        <View>
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable feedback="overlay"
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
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.md,
    backgroundColor: cabinet.glassField,
  },
  outline: {
    height: OUTLINE_HEIGHT,
    borderWidth: OUTLINE_BORDER,
    borderColor: cabinet.text,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  labeled: {
    gap: spacing.sm,
  },
  value: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  valueText: {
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
