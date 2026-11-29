import { Linking, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

type UpdateRequiredScreenProps = {
  storeUrl: string;
};

// Блокувальний екран (крок 0.6): версія нижча за minSupported.
// Кнопка — за зразком .fata-button--wine розміру l; окремий Button з'явиться на кроці 1.3.
export function UpdateRequiredScreen({ storeUrl }: UpdateRequiredScreenProps) {
  return (
    <SafeAreaView style={styles.root} testID="update-required">
      <View style={styles.content}>
        <Text variant="heading" accessibilityRole="header" style={styles.center}>
          Потрібне оновлення
        </Text>
        <Text color={cabinet.textMuted} style={styles.center}>
          Ця версія fata.studio застаріла. Оновіть застосунок, щоб продовжити.
        </Text>
      </View>
      {storeUrl ? (
        <Pressable
          accessibilityRole="button"
          testID="update-required-store"
          onPress={() => void Linking.openURL(storeUrl)}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text variant="buttonL" color={brand.lime}>
            Оновити
          </Text>
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const BUTTON_L_HEIGHT = 56; // .fata-button--l

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "space-between",
    backgroundColor: cabinet.background,
    padding: spacing.xxl,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
  },
  center: {
    textAlign: "center",
  },
  button: {
    height: BUTTON_L_HEIGHT,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.wine,
  },
  buttonPressed: {
    backgroundColor: cabinet.winePressed,
  },
});
