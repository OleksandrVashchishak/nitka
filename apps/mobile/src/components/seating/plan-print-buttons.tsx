// «Друк ▾» у шапці плану на всіх табах — одна бордова кнопка замість «PDF» і «Дизайн»;
// меню (шторка): «План у PDF», «Іменні картки», «Посадкова карта» (скоро). Поки PDF
// готується, на кнопці крутилка.
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";

import { ChevronDownIcon } from "@/icons/list-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

const HEIGHT = 33; // .seat-plan-btn на мобілці вебу
const BORDER = 1;

type Props = {
  saving: boolean;
  onPress: () => void;
};

export function PlanPrintButton({ saving, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Друк"
      accessibilityState={{ busy: saving }}
      disabled={saving}
      testID="seat-plan-print"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Text variant="seatPlanButton" color={cabinet.surface}>
        Друк
      </Text>
      {saving ? (
        <ActivityIndicator size="small" color={cabinet.surface} />
      ) : (
        <ChevronDownIcon size={16} color={cabinet.surface} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    borderColor: brand.wine,
    backgroundColor: brand.wine,
  },
  pressed: {
    backgroundColor: cabinet.winePressed,
  },
});
