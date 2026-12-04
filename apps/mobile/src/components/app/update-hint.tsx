import { Linking, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

type UpdateHintProps = {
  storeUrl: string;
  onDismiss: () => void;
};

const HIT_SLOP = 12; // зона дотику ≥ 44 pt (DEV-RULES §9)

// Ненав'язлива підказка про нову версію (крок 0.6), знизу над безпечною зоною.
export function UpdateHint({ storeUrl, onDismiss }: UpdateHintProps) {
  return (
    <SafeAreaView edges={["bottom"]} style={styles.root} testID="update-hint">
      <View style={styles.card}>
        <Text variant="bodyMedium" style={styles.text}>
          Доступна нова версія fata.studio
        </Text>
        {storeUrl ? (
          <Pressable
            accessibilityRole="button"
            testID="update-hint-store"
            hitSlop={HIT_SLOP}
            onPress={() => {
              onDismiss();
              void Linking.openURL(storeUrl);
            }}
          >
            <Text variant="buttonS" color={brand.wine}>
              Оновити
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрити"
          testID="update-hint-close"
          hitSlop={HIT_SLOP}
          onPress={onDismiss}
        >
          <Text variant="bodyMedium" color={cabinet.textMuted}>
            ✕
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.xxl,
    borderWidth: 1,
    borderColor: cabinet.line,
    backgroundColor: cabinet.surface,
  },
  text: {
    flex: 1,
  },
});
