// Банер «Плануйте разом з …». Логіка — partner-invite-banner.tsx у вебі. Вигляд мобілки:
// біла картка з двома аватарками (ваша + порожнє коло з «+» для партнера), хрестик, кнопка на всю ширину.
// Лінк запрошення у вебі копіюється в буфер; тут — системне «Поділитися» (DECISIONS.md №10).
import { Pressable, StyleSheet, View } from "react-native";

import { PlusIcon } from "@/icons/inspiration-icons";
import { CloseIcon } from "@/icons/list-icons";
import { uaNameAccusative, uaNameInstrumental } from "@/lib/ua-name-case";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";

const AVATAR = 44;
const AVATAR_BORDER = 2;
const AVATAR_OVERLAP = -10;
const PLUS_SIZE = 18;
const CLOSE_SIZE = 20;
const HIT_SLOP = 12;
const PRESSED_OPACITY = 0.7; // .partner-invite-banner__dismiss:hover

type Props = {
  ownerName: string;
  partnerName: string;
  busy: boolean;
  onInvite: () => void;
  onDismiss: () => void;
};

export function PartnerInviteBanner({ ownerName, partnerName, busy, onInvite, onDismiss }: Props) {
  const initial = ownerName.trim().charAt(0).toUpperCase();
  const name = partnerName.trim();
  // Ім'я партнера ще не відоме — «з партнером» / «партнера».
  const withPartner = name ? uaNameInstrumental(name) : "партнером";
  const partnerAccusative = name ? uaNameAccusative(name) : "партнера";

  return (
    <View style={styles.banner} testID="overview-invite">
      <View style={styles.head}>
        <View style={styles.avatars}>
          <View style={[styles.avatar, styles.owner]}>
            <Text variant="ctaTitle" color={brand.ink}>
              {initial}
            </Text>
          </View>
          <View style={[styles.avatar, styles.partner]}>
            <PlusIcon size={PLUS_SIZE} color={brand.ink} />
          </View>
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
      <View style={styles.texts}>
        <Text variant="ctaTitle">{`Плануйте разом з ${withPartner}`}</Text>
        <Text variant="bodyMedium" color={cabinet.textSubtle}>
          Разом бачитимете задачі, гостей і бюджет та зможете все редагувати.
        </Text>
      </View>
      <Button tone="ink" size="s" fullWidth loading={busy} loadingText="…" testID="overview-invite-send" onPress={onInvite}>
        {`Запросити ${partnerAccusative}`}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  avatars: {
    flexDirection: "row",
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: AVATAR_BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  owner: {
    backgroundColor: brand.lavender,
    borderColor: cabinet.surface,
  },
  partner: {
    marginLeft: AVATAR_OVERLAP,
    backgroundColor: brand.lime,
    borderColor: cabinet.lineStrong,
    borderStyle: "dashed",
  },
  texts: {
    gap: spacing.sm,
  },
  pressed: {
    opacity: PRESSED_OPACITY,
  },
});
