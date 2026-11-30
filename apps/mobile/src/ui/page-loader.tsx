// Порт PageLoader (ui-loader.tsx): лого, підпис, індикатор. Кільця й крапки вебу — CSS-анімації;
// тут системний ActivityIndicator у кольорі бренду.
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { BrandLogo } from "@/icons/brand-logo";
import { brand, cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";

const MIN_HEIGHT = 280;

export function PageLoader({ label = "Завантаження…" }: { label?: string }) {
  return (
    <View style={styles.root} accessibilityRole="progressbar" accessibilityLabel={label} testID="page-loader">
      <ActivityIndicator size="large" color={brand.wine} />
      <BrandLogo />
      <Text color={brand.inkSoft}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    minHeight: MIN_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxl,
    backgroundColor: cabinet.background,
  },
});
