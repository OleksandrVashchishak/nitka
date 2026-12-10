// Дії з гостем плану (seating-plan-popovers.tsx): у вебі — поповер біля місця (GuestSeatPopover)
// і шторка гостя зі списку (GuestListPopover, variant="sheet"); в апці обидва — шторка.
// Шапка: ім’я, група (для дитини — де сидить) і стіл; внизу — статус відповіді.
// «Посадити за стіл…» / «Пересадити за інший стіл…» — вибір стола, «Показати на карті» — місце на карті.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { SeatClockIcon, SeatRsvpYesIcon } from "@/icons/seating-icons";
import type { RsvpStatus } from "@/lib/guests-api";
import { rsvpFooterLabel } from "@/lib/seating-guests";
import type { GuestPopoverInfo } from "@/lib/seating-plan";
import { uaNameGenitive, uaNameInstrumental } from "@/lib/ua-name-case";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;
const ACTION_PADDING_V = 14;

export type GuestSheetKind = "seat" | "list";

type Props = {
  kind: GuestSheetKind;
  info: GuestPopoverInfo | null;
  onClose: () => void;
  onFree: () => void;
  onSwap: (otherKey: string) => void;
  onSetRsvp: (status: RsvpStatus) => void;
  onDetach: () => void;
  /** Вибрати стіл, за який посадити / пересадити гостя. */
  onPickTable: () => void;
  /** Гість сидить — показати його місце на карті. */
  onShowOnMap: () => void;
};

type Item = { key: string; label: string; onPress: () => void };

export function GuestActionsSheet({
  kind,
  info,
  onClose,
  onFree,
  onSwap,
  onSetRsvp,
  onDetach,
  onPickTable,
  onShowOnMap,
}: Props) {
  // Поки шторка закривається, показуємо останнього гостя (і ту саму варіацію шторки).
  const [shown, setShown] = useState(info);
  const [shownKind, setShownKind] = useState(kind);
  if (info && (info !== shown || kind !== shownKind)) {
    setShown(info);
    setShownKind(kind);
  }

  const items: Item[] = [];
  if (shown && shownKind === "seat") {
    items.push({ key: "move", label: "Пересадити за інший стіл…", onPress: onPickTable });
    items.push({ key: "free", label: "Звільнити місце", onPress: onFree });
    for (const c of shown.swapCandidates) {
      items.push({ key: `swap-${c.key}`, label: `Поміняти місцями з ${uaNameInstrumental(c.name)}`, onPress: () => onSwap(c.key) });
    }
  } else if (shown) {
    if (!shown.inHighChair) {
      items.push({
        key: "move",
        label: shown.tableLabel ? "Пересадити за інший стіл…" : "Посадити за стіл…",
        onPress: onPickTable,
      });
    }
    if (shown.tableLabel) items.push({ key: "map", label: "Показати на карті", onPress: onShowOnMap });
    if (shown.rsvpStatus !== "MAYBE") {
      items.push({ key: "maybe", label: "Змінити статус на «Можливо прийде»", onPress: () => onSetRsvp("MAYBE") });
    }
    if (shown.rsvpStatus !== "NO") {
      items.push({ key: "no", label: "Змінити статус на «Не прийде»", onPress: () => onSetRsvp("NO") });
    }
    if (shown.rsvpStatus !== "YES") {
      items.push({ key: "yes", label: "Змінити статус на «Прийде»", onPress: () => onSetRsvp("YES") });
    }
    if (shown.tableLabel && !shown.inHighChair) {
      items.push({ key: "unseat", label: "Залишити поки що без місця", onPress: onFree });
    }
    if (shown.linkedName && !shown.inHighChair) {
      items.push({ key: "detach", label: `Від’єднати від ${uaNameGenitive(shown.linkedName)}`, onPress: onDetach });
    }
  }

  return (
    <Sheet open={info !== null} onClose={onClose} testID="seat-guest-sheet">
      {shown ? (
        <>
          <View style={styles.head}>
            <View style={styles.headRow}>
              <Text variant="seatPopName" style={styles.flex}>
                {shown.name}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
                <CloseIcon />
              </Pressable>
            </View>
            <View style={styles.meta}>
              <Text variant="seatPopMeta" color={cabinet.seatMuted} style={styles.flexShrink}>
                {`${shown.groupLabel || "Без групи"}${shown.childSeatLabel ? ` — ${shown.childSeatLabel}` : ""}`}
              </Text>
              <Text variant="seatPopMeta" color={cabinet.seatMuted}>
                {shown.tableLabel || "Без столу"}
              </Text>
            </View>
          </View>
          {items.length > 0 ? (
            <View style={styles.actions}>
              {items.map((item) => (
                <Pressable feedback="none"
                  key={item.key}
                  accessibilityRole="button"
                  testID={`seat-guest-${item.key}`}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                  onPress={item.onPress}
                >
                  <Text variant="bodyMedium">{item.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.footer}>
            {shown.rsvpStatus === "YES" ? <SeatRsvpYesIcon /> : <SeatClockIcon />}
            <Text variant="seatPlanAutosave" color={cabinet.seatMuted}>
              {rsvpFooterLabel(shown.rsvpStatus)}
            </Text>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  head: {
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanPopLine,
  },
  headRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  meta: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  actions: {
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanPopLine,
  },
  action: {
    paddingVertical: ACTION_PADDING_V,
    paddingHorizontal: spacing.xl,
  },
  pressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.ml,
  },
});
