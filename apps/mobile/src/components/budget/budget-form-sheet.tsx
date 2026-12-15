// Форма «Внести / Редагувати витрату» (CabinetOverlay drawer у budget-page.tsx):
// на мобілці — шторка на всю висоту з кнопками стовпчиком.
import { Keyboard, StyleSheet, View } from "react-native";

import { CloseIcon } from "@/icons/list-icons";
import { PLAN_CATEGORY_OPTIONS } from "@/components/checklist/checklist";
import type { ExternalVendor } from "@/lib/dashboard-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { useDiscardConfirm } from "@/ui/use-discard-confirm";
import { Sheet, SheetFormScroll, SheetStackedActions } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

import { MENU_PAYERS, payerLabels, VENDOR_CATEGORY, type BudgetFormState } from "./budget";
import { PayerAvatar } from "./payer-avatar";

const HIT_SLOP = 12;
const AMOUNT_FLEX = 1.6; // .cabinet-budget-amount-row: 1.6fr 1fr

const CURRENCY_OPTIONS = [
  { value: "UAH", label: "грн" },
  { value: "USD", label: "$ Долари" },
] as const;
const STATUS_OPTIONS = [
  { value: "planned", label: "Заплановано" },
  { value: "paid", label: "Сплачено" },
] as const;
/** Ті самі категорії, що на Завданнях. */
const CATEGORY_OPTIONS = PLAN_CATEGORY_OPTIONS;

type BudgetFormSheetProps = {
  open: boolean;
  form: BudgetFormState;
  vendors: readonly ExternalVendor[];
  warning: string | null;
  ownerName: string;
  partnerName: string;
  saving: boolean;
  onChange: (form: BudgetFormState) => void;
  onSave: () => void;
  onClose: () => void;
};

export function BudgetFormSheet({
  open,
  form,
  vendors,
  warning,
  ownerName,
  partnerName,
  saving,
  onChange,
  onSave,
  onClose,
}: BudgetFormSheetProps) {
  const { dirty, requestClose, discardConfirm } = useDiscardConfirm(open, form, onClose);
  const set = (patch: Partial<BudgetFormState>) => onChange({ ...form, ...patch });
  const labels = payerLabels(ownerName, partnerName);

  return (
    <>
      <Sheet
      open={open}
      preventDismiss={dirty}
      onClose={requestClose}
      fullHeight
      testID="budget-form"
      header={
        <View style={styles.head}>
          {/* flex: на Android курсив у тісно виміряному тексті губить друге слово */}
          <Text variant="heading" accessibilityRole="header" style={styles.title}>
            {form.editingId ? "Редагувати витрату" : "Внести витрату"}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={requestClose}>
            <CloseIcon />
          </Pressable>
        </View>
      }
      footer={
        <SheetStackedActions>
          <Button
            tone="black"
            size="m"
            fullWidth
            loading={saving}
            loadingText="…"
            testID="budget-form-save"
            onPress={onSave}
          >
            Зберегти
          </Button>
          <Button tone="ghost" size="m" fullWidth testID="budget-form-cancel" onPress={requestClose}>
            Скасувати
          </Button>
        </SheetStackedActions>
      }
    >
      <SheetFormScroll
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <TextInput
          label="Що ви оплатили *"
          value={form.title}
          onChangeText={(title) => set({ title })}
          placeholder="Наприклад: Пробна зачіска"
          testID="budget-form-title"
        />
        <View style={styles.amountRow}>
          <View style={styles.amount}>
            <TextInput
              label="Сума *"
              value={form.amount}
              onChangeText={(amount) => set({ amount })}
              placeholder="Внесіть суму"
              keyboardType="decimal-pad"
              testID="budget-form-amount"
            />
          </View>
          <View style={styles.currency}>
            <Select
              variant="field"
              label="Оберіть валюту"
              fieldLabel="Оберіть валюту"
              value={form.currency}
              options={CURRENCY_OPTIONS}
              onChange={(currency) => set({ currency })}
              onOpen={Keyboard.dismiss}
              testID="budget-form-currency"
            />
          </View>
        </View>
        <Select
          variant="field"
          label="Оберіть категорію"
          fieldLabel="Оберіть категорію"
          value={form.category}
          options={CATEGORY_OPTIONS}
          placeholder="Обрати категорію"
          onChange={(category) => set({ category })}
          onOpen={Keyboard.dismiss}
          testID="budget-form-category"
        />
        {form.category === VENDOR_CATEGORY ? (
          <Select
            variant="field"
            label="Оберіть підрядника"
            fieldLabel="Оберіть підрядника *"
            value={form.vendorId}
            options={vendors.map((v) => ({ value: v.id, label: v.name }))}
            placeholder="Обрати підрядника"
            onChange={(vendorId) => set({ vendorId })}
            onOpen={Keyboard.dismiss}
            testID="budget-form-vendor"
          />
        ) : null}
        <Select
          variant="field"
          label="Статус"
          fieldLabel="Статус *"
          value={form.status}
          options={STATUS_OPTIONS}
          placeholder="Обрати статус"
          onChange={(status) => set({ status })}
          onOpen={Keyboard.dismiss}
          testID="budget-form-status"
        />
        <Select
          variant="field"
          label="Хто оплачує"
          fieldLabel="Хто оплачує"
          value={form.payer}
          options={MENU_PAYERS.map((payer) => ({ value: payer, label: labels[payer] }))}
          onChange={(payer) => set({ payer })}
          startAdornment={<PayerAvatar payer={form.payer} ownerName={ownerName} partnerName={partnerName} />}
          onOpen={Keyboard.dismiss}
          testID="budget-form-payer"
        />
        {warning ? (
          <Text color={cabinet.budgetWarning} accessibilityLiveRegion="polite" testID="budget-form-warning">
            {warning}
          </Text>
        ) : null}
      </SheetFormScroll>
    </Sheet>
      {discardConfirm}
    </>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.lineNeutral,
  },
  title: {
    flex: 1,
  },
  body: {
    gap: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  amountRow: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  amount: {
    flex: AMOUNT_FLEX,
  },
  currency: {
    flex: 1,
  },
});
