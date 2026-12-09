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
const BUTTON = 36; // кругла кнопка, як пошук на Гостях (.cabinet-search-button)
const BELL_STROKE = 1.8; // 1.5 на світлому фоні виглядала надто тонкою

export function NotificationBell({ size }: { size: number }) {
  const unread = useUnreadNotifications();
  const badge = bellBadgeText(unread);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `Сповіщення: ${newNotificationsLabel(unread)}` : "Сповіщення"}
      hitSlop={spacing.md}
      style={styles.button}
      testID="header-bell"
      onPress={() => router.push("/notifications")}
    >
      <BellIcon size={size} strokeWidth={BELL_STROKE} />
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
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.searchButton,
  },
  badge: {
    position: "absolute",
    top: -spacing.xxs,
    right: -spacing.xxs,
    minWidth: BADGE,
    height: BADGE,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: brand.blaze,
    alignItems: "center",
    justifyContent: "center",
  },
});
