// Картки списку (.cabinet-vendors-row на ≤767px): тип без підрядника («+ Додати», кошик) і
// доданий підрядник (тип, статус, «…», виконавець, контакт, до сплати й завдаток).
import { StyleSheet, View } from "react-native";

import { MoreIcon } from "@/icons/list-icons";
import { TrashIcon } from "@/icons/row-icons";
import { brand, cabinet, fontScale, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import type { VendorListRow } from "./vendors";

const MIN_HEIGHT = 78;
const ADD_WIDTH = 136; // у вебі 120: у RN-кнопки більший відступ, «+ Додати» переносилось
const ICON_BUTTON = 32;
const DOT = 6;
const HIT_SLOP = 6;

type EmptyRow = Extract<VendorListRow, { kind: "empty" }>;
type FilledRow = Extract<VendorListRow, { kind: "vendor" }>;

export function VendorTypeRow({ row, onAdd, onRemove }: { row: EmptyRow; onAdd: () => void; onRemove: () => void }) {
  return (
    <View style={[styles.card, styles.emptyCard]}>
      <Text variant="subheading" style={styles.flex} maxFontSizeMultiplier={fontScale.display}>
        {row.title}
      </Text>
      <View style={styles.add}>
        <Button tone="ink" size="m" fullWidth testID={`vendor-add-${row.slug}`} onPress={onAdd}>
          + Додати
        </Button>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Видалити тип підрядника: ${row.title}`}
        testID={`vendor-remove-type-${row.slug}`}
        hitSlop={HIT_SLOP}
        style={styles.iconButton}
        onPress={onRemove}
      >
        <TrashIcon color={cabinet.textMuted} />
      </Pressable>
    </View>
  );
}

export function VendorCard({ row, onMenu }: { row: FilledRow; onMenu: () => void }) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text variant="subheading" style={styles.flex} maxFontSizeMultiplier={fontScale.display}>
          {row.title}
        </Text>
        <View style={[styles.badge, row.booked && styles.badgeBooked]}>
          <View style={styles.dot} />
          <Text variant="chip">{row.booked ? "Заброньовано" : "Не заброньовано"}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Меню підрядника: ${row.vendor.name}`}
          testID={`vendor-menu-${row.vendor.id}`}
          hitSlop={HIT_SLOP}
          style={styles.iconButton}
          onPress={onMenu}
        >
          <MoreIcon />
        </Pressable>
      </View>
      <Cell label="Виконавець" value={row.vendor.name} />
      <Cell label={row.contactLabel} value={row.contact} />
      {row.booked ? (
        <View style={styles.money}>
          <View style={styles.moneyCell}>
            <Cell label="До сплати" value={row.balance} />
          </View>
          <View style={styles.moneyCell}>
            <Cell label="Завдаток" value={row.deposit} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.cell}>
      <Text variant="segmentS" color={cabinet.textMuted}>
        {label}
      </Text>
      <Text variant="bodyStrong" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
    minHeight: MIN_HEIGHT,
  },
  flex: {
    flex: 1,
  },
  add: {
    width: ADD_WIDTH,
  },
  iconButton: {
    width: ICON_BUTTON,
    height: ICON_BUTTON,
    alignItems: "center",
    justifyContent: "center",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.ml,
    paddingVertical: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: cabinet.vendorBadge,
  },
  badgeBooked: {
    backgroundColor: brand.lime,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: cabinet.text,
  },
  cell: {
    gap: spacing.xs,
  },
  money: {
    flexDirection: "row",
    gap: spacing.md,
  },
  moneyCell: {
    flex: 1,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: cabinet.lineNeutral,
  },
});
