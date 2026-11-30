import { StyleSheet, View } from "react-native";

import { useAuthStore } from "@/lib/auth-store";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";

// Тимчасовий екран після входу — його замінять таби кроку 1.4.
export function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <View style={styles.root}>
      <Text variant="title" accessibilityRole="header" testID="home-title">
        fata.studio
      </Text>
      {user ? (
        <Text color={cabinet.textMuted} testID="home-user">
          {user.name}
        </Text>
      ) : null}
      <Button tone="outline" size="m" testID="home-logout" onPress={() => void logout()}>
        Вийти з акаунту
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xl,
    backgroundColor: cabinet.background,
  },
});
