// «Додати стіл ▾»: над картою — компактна й світла (quiet), щоб не перебивати карту;
// у табі «Столи» теж світла й компактна; темна на всю ширину — fullWidth без quiet. Меню видів столу — шторка (ActionSheet) у плані.
import { Pressable, StyleSheet, View } from "react-native";

import { ChevronDownIcon } from "@/icons/list-icons";
import { PlanAddIcon } from "@/icons/seating-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

const HEIGHT = 36;

type Props = { fullWidth?: boolean; quiet?: boolean; testID: string; onPress: () => void };

export function AddTableButton({ fullWidth, quiet, testID, onPress }: Props) {
  const color = quiet ? brand.ink : cabinet.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Обрати вид столу"
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        fullWidth && styles.full,
        quiet && styles.quiet,
        pressed && (quiet ? styles.quietPressed : styles.pressed),
      ]}
      onPress={onPress}
    >
      <PlanAddIcon color={color} />
      <Text variant="seatPlanButton" color={color}>
        Додати стіл
      </Text>
      <View>
        <ChevronDownIcon size={16} color={color} />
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
  quiet: {
    borderWidth: 1,
    borderColor: cabinet.divider,
    backgroundColor: cabinet.surface,
  },
  quietPressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
});
