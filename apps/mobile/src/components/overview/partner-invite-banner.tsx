// Банер «Запросіть …». Логіка — partner-invite-banner.tsx у вебі, вигляд — Figma mobile-dashboard
// (стартовий стан): вертикальна лаймова картка, хрестик, кнопка на всю ширину.
// Лінк запрошення у вебі копіюється в буфер; тут — системне «Поділитися» (DECISIONS.md №10).
import { Pressable, StyleSheet, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { SmsIcon } from "@/icons/overview-icons";
import { uaNameAccusative } from "@/lib/ua-name-case";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";

const ICON_SIZE = 24;
const CLOSE_SIZE = 20;
const TEXT_OPACITY = 0.75;
const HIT_SLOP = 12;
const PRESSED_OPACITY = 0.7; // .partner-invite-banner__dismiss:hover

type Props = {
  partnerName: string;
  busy: boolean;
  onInvite: () => void;
  onDismiss: () => void;
};

export function PartnerInviteBanner({ partnerName, busy, onInvite, onDismiss }: Props) {
  const name = uaNameAccusative(partnerName);

  return (
    <View style={styles.banner} testID="overview-invite">
      <View style={styles.texts}>
        <View style={styles.head}>
          <View style={styles.title}>
            <SmsIcon size={ICON_SIZE} />
            <Text variant="label" color={cabinet.black} style={styles.shrink}>
              {`Запросіть ${name}`}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Закрити"
            hitSlop={HIT_SLOP}
            testID="overview-invite-dismiss"
            onPress={onDismiss}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <CloseIcon size={CLOSE_SIZE} />
          </Pressable>
        </View>
        <Text variant="caption" color={cabinet.black} style={styles.text}>
          {`Додайте ${name} до спільного доступу, щоб разом бачити та редагувати ваш дашборд.`}
        </Text>
      </View>
      <Button tone="ink" size="s" fullWidth loading={busy} loadingText="…" testID="overview-invite-send" onPress={onInvite}>
        Запросити
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: brand.lime,
    boxShadow: cabinet.liftShadow,
  },
  texts: {
    gap: spacing.md,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  title: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flexShrink: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
  text: {
    opacity: TEXT_OPACITY,
  },
});
