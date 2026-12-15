// Форма «Додати / Редагувати підрядника» (дровер у вебі) — шторка на всю висоту.
import { Keyboard, StyleSheet, View } from "react-native";

import {
  VENDOR_CONTACT_METHODS,
  VENDOR_CURRENCIES,
  VENDOR_MANAGER_CATEGORIES,
  type VendorContactMethod,
  type VendorCurrency,
} from "@/lib/vendor-manager";
import { spacing } from "@/theme";
import { ChoiceChips } from "@/ui/choice-chips";
import { PhoneInput } from "@/ui/phone-input";
import { Select } from "@/ui/select";
import { useDiscardConfirm } from "@/ui/use-discard-confirm";
import { Sheet, SheetFormScroll } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { SheetActions, SheetHead } from "./sheet-parts";
import { contactField, type VendorForm } from "./vendors";

const AMOUNT_FLEX = 1.35; // .cabinet-vendors-money-row: 1.35fr 1fr

const CATEGORY_OPTIONS = VENDOR_MANAGER_CATEGORIES.map((c) => ({ value: c.slug, label: c.name }));
const CURRENCY_OPTIONS = VENDOR_CURRENCIES.map((c) => ({ value: c.id, label: c.label }));
const STATUS_OPTIONS = [
  { value: "open", label: "Не заброньовано" },
  { value: "booked", label: "Заброньовано" },
] as const;

const CONTACT_FIELDS: Partial<Record<VendorContactMethod, { label: string; placeholder: string }>> = {
  instagram: { label: "Instagram підрядника", placeholder: "@username" },
  email: { label: "Email підрядника", placeholder: "name@example.com" },
  telegram: { label: "Telegram підрядника", placeholder: "@username" },
};
const OTHER_CONTACT = { label: "Контакт підрядника", placeholder: "Телефон або інший контакт" };
const PHONE_METHODS: readonly VendorContactMethod[] = ["phone", "viber", "messenger"];

type VendorFormSheetProps = {
  open: boolean;
  form: VendorForm;
  saving: boolean;
  onChange: (form: VendorForm) => void;
  onSave: () => void;
  onClose: () => void;
};

export function VendorFormSheet({ open, form, saving, onChange, onSave, onClose }: VendorFormSheetProps) {
  const { dirty, requestClose, discardConfirm } = useDiscardConfirm(open, form, onClose);
  const set = (patch: Partial<VendorForm>) => onChange({ ...form, ...patch });
  const field = contactField(form.contactMethod);
  const contact = CONTACT_FIELDS[form.contactMethod] ?? OTHER_CONTACT;

  function moneyRow(label: string, key: "deposit" | "balance") {
    const currencyKey = `${key}Currency` as const;
    return (
      <View style={styles.moneyRow}>
        <View style={styles.amount}>
          <TextInput
            label={label}
            value={form[key]}
            onChangeText={(value) => set({ [key]: value })}
            placeholder="0"
            keyboardType="decimal-pad"
            testID={`vendor-form-${key}`}
          />
        </View>
        <View style={styles.currency}>
          <Select
            variant="field"
            label="Валюта"
            fieldLabel="Валюта"
            value={form[currencyKey]}
            options={CURRENCY_OPTIONS}
            onChange={(value: VendorCurrency) => set({ [currencyKey]: value })}
            onOpen={Keyboard.dismiss}
            testID={`vendor-form-${key}-currency`}
          />
        </View>
      </View>
    );
  }

  return (
    <>
      <Sheet
      open={open}
      preventDismiss={dirty}
      onClose={requestClose}
      fullHeight
      testID="vendor-form"
      header={<SheetHead title={form.editingId ? "Редагувати підрядника" : "Додати підрядника"} onClose={requestClose} />}
      footer={
        <SheetActions saving={saving} loadingText="Зберігаємо…" testID="vendor-form" onCancel={requestClose} onSave={onSave} />
      }
    >
      <SheetFormScroll
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <Select
          variant="field"
          label="Тип підрядника"
          fieldLabel="Тип підрядника"
          value={form.category}
          options={CATEGORY_OPTIONS}
          placeholder="Обрати тип"
          onChange={(category) => set({ category })}
          onOpen={Keyboard.dismiss}
          scrollable
          testID="vendor-form-category"
        />
        {form.category === "other" ? (
          <TextInput
            label="Назва підрядника"
            value={form.customLabel}
            onChangeText={(customLabel) => set({ customLabel })}
            placeholder="Наприклад: охоронець, водій автобуса"
            testID="vendor-form-custom"
          />
        ) : null}
        <TextInput
          label="Імʼя підрядника"
          value={form.name}
          onChangeText={(name) => set({ name })}
          placeholder="Наприклад: Ліля Василенко"
          testID="vendor-form-name"
        />
        <View style={styles.labeled}>
          <Text variant="label">Спосіб спілкування</Text>
          <ChoiceChips
            label="Спосіб спілкування"
            value={form.contactMethod}
            options={VENDOR_CONTACT_METHODS}
            onChange={(contactMethod) => set({ contactMethod })}
            scrollable
            testID="vendor-form-method"
          />
        </View>
        {PHONE_METHODS.includes(form.contactMethod) ? (
          <PhoneInput
            label="Номер телефону підрядника"
            value={form.phone}
            onChange={(phone) => set({ phone })}
            testID="vendor-form-phone"
          />
        ) : (
          <TextInput
            label={contact.label}
            value={form[field]}
            onChangeText={(value) => set({ [field]: value })}
            placeholder={contact.placeholder}
            keyboardType={form.contactMethod === "email" ? "email-address" : "default"}
            autoCapitalize="none"
            autoCorrect={false}
            testID="vendor-form-contact"
          />
        )}
        <Select
          variant="field"
          label="Статус"
          fieldLabel="Статус"
          value={form.booked ? "booked" : "open"}
          options={STATUS_OPTIONS}
          onChange={(status) => set({ booked: status === "booked" })}
          onOpen={Keyboard.dismiss}
          testID="vendor-form-status"
        />
        {form.booked ? (
          <>
            {moneyRow("Завдаток", "deposit")}
            {moneyRow("Треба доплатити", "balance")}
          </>
        ) : null}
      </SheetFormScroll>
    </Sheet>
      {discardConfirm}
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  labeled: {
    gap: spacing.sm,
  },
  moneyRow: {
    flexDirection: "row",
    gap: spacing.ml,
  },
  amount: {
    flex: AMOUNT_FLEX,
  },
  currency: {
    flex: 1,
  },
});
