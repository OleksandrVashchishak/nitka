// Пункти меню витрати — ті самі, що cabinet-context-menu у budget-page.tsx.
import { StyleSheet, View } from "react-native";

import { ResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { cabinet, spacing } from "@/theme";
import type { ActionSheetItem } from "@/ui/action-sheet";

import { MENU_PAYERS, payerLabels, type BudgetRowData, type FormPayer } from "./budget";
import { PayerAvatar } from "./payer-avatar";

type Handlers = {
  ownerName: string;
  partnerName: string;
  busy: boolean;
  onEdit: () => void;
  onTogglePaid: () => void;
  onDelete: () => void;
  onPayer: (payer: FormPayer) => void;
};

export function budgetMenuItems(row: BudgetRowData, handlers: Handlers): ActionSheetItem[] {
  const { ownerName, partnerName, busy: disabled } = handlers;
  const labels = payerLabels(ownerName, partnerName);
  return [
    { key: "edit", label: "Редагувати", icon: <EditIcon />, disabled, onPress: handlers.onEdit },
    {
      key: "paid",
      label: row.paid ? "Позначити як заплановано" : "Позначити як сплачене",
      disabled,
      onPress: handlers.onTogglePaid,
    },
    {
      key: "delete",
      label: "Видалити",
      icon: <TrashIcon color={cabinet.danger} />,
      danger: true,
      disabled,
      onPress: handlers.onDelete,
    },
    { kind: "divider", key: "divider" },
    { kind: "label", key: "payer-label", label: "Хто оплачує" },
    ...MENU_PAYERS.map(
      (payer): ActionSheetItem => ({
        key: payer,
        label: labels[payer],
        icon:
          payer === "couple" ? (
            <View style={styles.pair}>
              <ResponsibleAvatar name={partnerName} tone="partner" />
              <ResponsibleAvatar name={ownerName} tone="owner" />
            </View>
          ) : (
            <PayerAvatar payer={payer} ownerName={ownerName} partnerName={partnerName} />
          ),
        active: row.payer === payer,
        disabled,
        onPress: () => handlers.onPayer(payer),
      }),
    ),
  ];
}

const styles = StyleSheet.create({
  pair: {
    flexDirection: "row",
    gap: spacing.xxs,
  },
});
