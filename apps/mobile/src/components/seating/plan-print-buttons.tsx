// «PDF» і «Дизайн ▾» у шапці плану (.seat-plan-actions на мобілці вебу: короткі підписи,
// на карті приховані). PDF — скляна (як поля фільтрів на градієнті), «Дизайн» — бордова; меню «Дизайн» — шторка.
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { ChevronDownIcon } from "@/icons/list-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

const HEIGHT = 33; // .seat-plan-btn на мобілці вебу
const BORDER = 1;

type Props = {
  saving: boolean;
  onPdf: () => void;
  onDesign: () => void;
};

export function PlanPrintButtons({ saving, onPdf, onDesign }: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Зберегти PDF"
        accessibilityState={{ busy: saving }}
        disabled={saving}
        testID="seat-plan-pdf"
        style={({ pressed }) => [styles.button, styles.ghost, pressed && styles.ghostPressed]}
        onPress={onPdf}
      >
        {saving ? (
          <ActivityIndicator size="small" color={brand.ink} />
        ) : (
          <Text variant="seatPlanButton" color={brand.ink}>
            PDF
          </Text>
        )}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Дизайн для друку"
        testID="seat-plan-design"
        style={({ pressed }) => [styles.button, styles.wine, pressed && styles.winePressed]}
        onPress={onDesign}
      >
        <Text variant="seatPlanButton" color={cabinet.surface}>
          Дизайн
        </Text>
        <ChevronDownIcon size={16} color={cabinet.surface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    height: HEIGHT,
    minWidth: HEIGHT,
    paddingHorizontal: spacing.lx,
    borderRadius: radii.pill,
    borderWidth: BORDER,
  },
  ghost: {
    borderColor: cabinet.glassFieldBorder,
    backgroundColor: cabinet.glassField,
  },
  ghostPressed: {
    backgroundColor: cabinet.surface,
  },
  wine: {
    borderColor: brand.wine,
    backgroundColor: brand.wine,
  },
  winePressed: {
    backgroundColor: cabinet.winePressed,
  },
});
