// Сегментовані чіпи в капсулі (.cabinet-guests-methods / .cabinet-guests-age-toggle):
// біла капсула з рамкою, обраний варіант — лаймовий. Якщо не влазить — горизонтальна прокрутка.
import { ScrollView, StyleSheet, View } from "react-native";

import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

export type ChoiceChipsProps<T extends string> = {
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  scrollable?: boolean;
  /** "s" — компактні чіпи (перемикач віку в рядку +1, адаптив вебу: відступ 10, шрифт 12) */
  size?: "m" | "s";
  testID?: string;
};

const CAPSULE_HEIGHT = 40;
const CHIP_HEIGHT = 32;
const CAPSULE_PADDING = 4;

export function ChoiceChips<T extends string>({ value, options, onChange, label, scrollable, size = "m", testID }: ChoiceChipsProps<T>) {
  const chips = options.map((option) => {
    const selected = option.id === value;
    return (
      <Pressable
        key={option.id}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        testID={testID ? `${testID}-${option.id}` : undefined}
        style={[styles.chip, size === "s" && styles.chipS, selected && styles.chipActive]}
        onPress={() => {
          if (!selected) haptics.selection();
          onChange(option.id);
        }}
      >
        <Text variant={size === "s" ? "segmentS" : "segment"} numberOfLines={1}>
          {option.label}
        </Text>
      </Pressable>
    );
  });

  return (
    <View style={styles.capsule} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {scrollable ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {chips}
        </ScrollView>
      ) : (
        <View style={styles.row}>{chips}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    height: CAPSULE_HEIGHT,
    padding: CAPSULE_PADDING,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surface,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  chip: {
    height: CHIP_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: CHIP_HEIGHT / 2,
  },
  chipS: {
    paddingHorizontal: spacing.ml,
  },
  chipActive: {
    backgroundColor: brand.lime,
  },
});
