// «Додати стіл ▾» (.seat-plan-btn--dark на мобілці вебу): над картою — компактна,
// у табі «Столи» — на всю ширину. Меню видів столу — шторка (ActionSheet) у плані.
import { Pressable, StyleSheet, View } from "react-native";

import { ChevronDownIcon } from "@/icons/list-icons";
import { PlanAddIcon } from "@/icons/seating-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

const HEIGHT = 36;

type Props = { fullWidth?: boolean; testID: string; onPress: () => void };

export function AddTableButton({ fullWidth, testID, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Обрати вид столу"
      testID={testID}
      style={({ pressed }) => [styles.button, fullWidth && styles.full, pressed && styles.pressed]}
      onPress={onPress}
    >
      <PlanAddIcon />
      <Text variant="seatPlanButton" color={cabinet.surface}>
        Додати стіл
      </Text>
      <View>
        <ChevronDownIcon size={16} color={cabinet.surface} />
      </View>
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
    paddingHorizontal: spacing.lx,
    borderRadius: radii.pill,
    backgroundColor: brand.ink,
  },
  full: {
    alignSelf: "stretch",
  },
  pressed: {
    backgroundColor: cabinet.inkPressed,
  },
});
