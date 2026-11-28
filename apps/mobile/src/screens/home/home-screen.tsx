import { StyleSheet, Text, View } from "react-native";

// Тимчасовий екран кроку 0.3. Токени й шрифти з'являться на кроці 1.1.
export function HomeScreen() {
  return (
    <View style={styles.root}>
      <Text accessibilityRole="header" testID="home-title">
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
  },
});
