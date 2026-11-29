import { StyleSheet, View } from "react-native";

import { cabinet } from "@/theme";
import { Text } from "@/ui/text";

// Тимчасовий екран до кроку 1.3 (вхід).
export function HomeScreen() {
  return (
    <View style={styles.root}>
      <Text variant="title" accessibilityRole="header" testID="home-title">
        fata.studio
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.background,
  },
});
