// Рядок гостя (renderGuestRow у guests-page.tsx + .cabinet-guest-row на мобілці).
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { ResponsibleAvatar, ResponsibleAvatarDuo } from "@/components/cabinet/responsible-avatar";
import { RSVP_UI } from "@/components/guests/guest-list";
import { BabyIcon, MoreIcon, RsvpStatusIcon, type RsvpTone } from "@/icons/list-icons";
import { isInvitedGuest } from "@/components/guests/guest-invited";
import { partyHasChild } from "@/lib/guest-party";
import type { Guest } from "@/lib/guests-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const ROW_MIN_HEIGHT = 48;
const HIT_SLOP = 12;

const TONE_COLOR: Record<RsvpTone, string> = {
  yes: cabinet.statusYes,
  no: cabinet.statusNo,
  maybe: cabinet.statusPending,
  pending: cabinet.statusPending,
};

type GuestRowProps = {
  guest: Guest;
  ownerName: string;
  partnerName: string;
  onMenu?: (guest: Guest) => void;
};

export const GuestRow = memo(function GuestRow({ guest, ownerName, partnerName, onMenu }: GuestRowProps) {
  const ui = RSVP_UI[guest.rsvpStatus];
  const yes = guest.rsvpStatus === "YES";

  return (
    <View style={[styles.row, yes && styles.rowYes]} testID={`guest-row-${guest.id}`}>
      <View style={styles.main}>
        <Text variant="rowTitle" numberOfLines={1} style={styles.name}>
          {guest.name}
        </Text>
        {partyHasChild(guest) ? (
          <View accessibilityLabel="Є дитина в партії">
            <BabyIcon />
          </View>
        ) : null}
      </View>
      <View style={styles.meta}>
        {isInvitedGuest(guest) ? (
          <View style={styles.status}>
            <RsvpStatusIcon tone={ui.tone} color={TONE_COLOR[ui.tone]} />
            <Text variant="rowStatus" color={TONE_COLOR[ui.tone]}>
              {ui.label}
            </Text>
          </View>
        ) : null}
        {guest.side === "BOTH" || guest.side === "OTHER" ? (
          <ResponsibleAvatarDuo ownerName={ownerName} partnerName={partnerName} />
        ) : guest.side ? (
          <ResponsibleAvatar
            name={guest.side === "GROOM" ? partnerName : ownerName}
            tone={guest.side === "GROOM" ? "partner" : "owner"}
          />
        ) : null}
        {onMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Меню гостя: ${guest.name}`}
            testID={`guest-menu-${guest.id}`}
            hitSlop={HIT_SLOP}
            onPress={() => onMenu(guest)}
          >
            <MoreIcon />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.ml,
    minHeight: ROW_MIN_HEIGHT,
    padding: spacing.lg,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  rowYes: {
    backgroundColor: brand.lime,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  name: {
    flexShrink: 1,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  status: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
