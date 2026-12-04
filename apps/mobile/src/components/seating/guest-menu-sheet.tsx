// Меню ⋮ гостя у візарді розсадки (GuestRowMenu у seating-plan-popovers.tsx):
// «Від’єднати від …», якщо гість у ланцюжку, і блок «Статус» відповіді. Шторка замість поповера.
import { Pressable, StyleSheet, View } from "react-native";

import { SeatClockIcon, SeatRsvpYesIcon } from "@/icons/seating-icons";
import type { RsvpStatus } from "@/lib/guests-api";
import { rsvpFooterLabel } from "@/lib/seating-guests";
import { uaNameGenitive } from "@/lib/ua-name-case";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

type GuestMenuSheetProps = {
  guest: { name: string; status: RsvpStatus; linkedName: string | null } | null;
  onDetach: () => void;
  onClose: () => void;
};

const ITEM_PADDING_V = 14;

export function GuestMenuSheet({ guest, onDetach, onClose }: GuestMenuSheetProps) {
  return (
    <Sheet open={guest !== null} onClose={onClose} testID="seat-guest-menu">
      {guest ? (
        <>
          <Text variant="subheading" numberOfLines={1} style={styles.title}>
            {guest.name}
          </Text>
          {guest.linkedName ? (
            <>
              <Pressable
                testID="seat-guest-detach"
                accessibilityRole="button"
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
                onPress={() => {
                  onClose();
                  onDetach();
                }}
              >
                <Text variant="bodyMedium">{`Від’єднати від ${uaNameGenitive(guest.linkedName)}`}</Text>
              </Pressable>
              <View style={styles.divider} />
            </>
          ) : null}
          <View style={styles.status}>
            <Text variant="seatMenuLabel">СТАТУС</Text>
            <View style={styles.statusRow}>
              {guest.status === "YES" ? <SeatRsvpYesIcon /> : <SeatClockIcon />}
              <Text variant="bodyMedium">{rsvpFooterLabel(guest.status)}</Text>
            </View>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  item: {
    paddingVertical: ITEM_PADDING_V,
    paddingHorizontal: spacing.xl,
  },
  pressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
    marginHorizontal: spacing.xl,
    backgroundColor: cabinet.lineNeutral,
  },
  status: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.ml,
    paddingBottom: spacing.xl,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
});
