// Дзвіночок у шапці Огляду (.cabinet-bell + .cabinet-bell-badge): лічильник непрочитаних 1–9, далі «9+».
// Тап відкриває екран сповіщень (у вебі на мобільному адаптиві — /notifications).
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { useUnreadNotifications } from "@/components/notifications/use-notifications";
import { BellIcon } from "@/icons/cabinet-icons";
import { bellBadgeText, newNotificationsLabel } from "@/lib/notifications-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const BADGE = 18;

export function NotificationBell({ size }: { size: number }) {
  const unread = useUnreadNotifications();
  const badge = bellBadgeText(unread);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Сповіщення: ${newNotificationsLabel(unread)}` : "Сповіщення"}
      hitSlop={spacing.lg}
      testID="header-bell"
      onPress={() => router.push("/notifications")}
    >
      <BellIcon size={size} />
      {badge ? (
        <View style={styles.badge} testID="header-bell-badge">
          <Text variant="bellBadge" color={cabinet.surface}>
            {badge}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    top: -spacing.sm,
    right: -spacing.ml,
    minWidth: BADGE,
    height: BADGE,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: brand.blaze,
    alignItems: "center",
    justifyContent: "center",
  },
});
