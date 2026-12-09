// Картка витрати (.cabinet-budget-row, @media max-width: 767px): назва й «…», платник і категорія,
// лінія, статус і сума. Дата в адаптиві прихована.
import { StyleSheet, View } from "react-native";

import { MoreIcon } from "@/icons/list-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { categoryName, formatMoney, payerLabels, type BudgetRowData, type Currency } from "./budget";
import { PayerAvatar } from "./payer-avatar";

const PILL_HEIGHT = 25;
const PAID_DOT = 8; // Figma Status Badge: крапка 8
const HIT_SLOP = 12;

type BudgetRowProps = {
  row: BudgetRowData;
  currency: Currency;
  ownerName: string;
  partnerName: string;
  onMenu: (row: BudgetRowData) => void;
};

export function BudgetRow({ row, currency, ownerName, partnerName, onMenu }: BudgetRowProps) {
  return (
    <View style={styles.card} testID={`budget-row-${row.id}`}>
      <View style={styles.head}>
        <Text variant="budgetTitle" style={styles.flex}>
          {row.title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Меню витрати: ${row.title}`}
          hitSlop={HIT_SLOP}
          testID={`budget-menu-${row.id}`}
          onPress={() => onMenu(row)}
        >
          <MoreIcon />
        </Pressable>
      </View>
      <View style={styles.meta}>
        <View accessibilityLabel={payerLabels(ownerName, partnerName)[row.payer]}>
          <PayerAvatar payer={row.payer} ownerName={ownerName} partnerName={partnerName} />
        </View>
        {row.uiCategory ? (
          <View style={[styles.pill, styles.category]}>
            <Text variant="tag">{categoryName(row.uiCategory)}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.rule} />
      <View style={styles.foot}>
        <View style={[styles.pill, row.paid ? styles.paid : styles.planned]}>
          {row.paid ? <View style={styles.dot} /> : null}
          <Text variant="tag">{row.paid ? "Сплачено" : "Заплановано"}</Text>
        </View>
        <Text variant="budgetAmount">{formatMoney(row.amount, currency)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Figma Vendor Card: 16 по боках, 8 зверху й знизу, між рядками рівно 16
  card: {
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.xs,
    backgroundColor: cabinet.surface,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: PILL_HEIGHT,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.pill,
  },
  category: {
    paddingHorizontal: spacing.md,
    backgroundColor: cabinet.budgetCategory,
  },
  rule: {
    height: 1,
    backgroundColor: cabinet.lineNeutral,
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  paid: {
    backgroundColor: brand.lime,
  },
  planned: {
    borderWidth: 1,
    borderColor: cabinet.budgetPlanned,
  },
  dot: {
    width: PAID_DOT,
    height: PAID_DOT,
    borderRadius: PAID_DOT / 2,
    backgroundColor: brand.ink,
  },
});
