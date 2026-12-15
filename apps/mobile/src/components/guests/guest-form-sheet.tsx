// Форма «Додати / Редагувати гостя» (крок 1.6). Еталон — CabinetOverlay з
// guests-page.tsx вебу (на мобілці — дровер на весь екран); тут — шторка на всю висоту.
import { StyleSheet, View } from "react-native";

import { FieldOnGreyContext } from "@/ui/field-style";

import {
  CHILD_NEED_OPTIONS,
  contactLabel,
  contactPlaceholder,
  emptyCompanion,
  INVITE_METHODS,
  patchCompanion,
  RSVP_FORM_OPTIONS,
  usesPhoneMask,
  type CompanionDraft,
  type GuestFormState,
} from "@/components/guests/guest-form";
import { RSVP_UI } from "@/components/guests/guest-list";
import { CloseIcon, RsvpStatusIcon, type RsvpTone } from "@/icons/list-icons";
import { AddCircleIcon, TrashIcon } from "@/icons/row-icons";
import type { ChildNeed } from "@/lib/guest-party";
import type { RsvpStatus } from "@/lib/guests-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ChoiceChips } from "@/ui/choice-chips";
import { Field } from "@/ui/field";
import { PhoneInput } from "@/ui/phone-input";
import { Select } from "@/ui/select";
import { useDiscardConfirm } from "@/ui/use-discard-confirm";
import { Sheet, SheetFormScroll } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

const PLUS_ONE_HEIGHT = 44; // .cabinet-guests-plusone
const REMOVE_WIDTH = 36; // .cabinet-guests-plus-remove на мобілці
const REMOVE_HEIGHT = 40;
const HIT_SLOP = 12;

const TONE_COLOR: Record<RsvpTone, string> = {
  yes: cabinet.statusYes,
  no: cabinet.statusNo,
  maybe: cabinet.statusPending,
  pending: cabinet.statusPending,
};

const AGE_OPTIONS = [
  { id: "adult", label: "Дорослий" },
  { id: "child", label: "Дитина" },
] as const;

type GuestFormSheetProps = {
  open: boolean;
  form: GuestFormState;
  onChange: (form: GuestFormState) => void;
  ownerName: string;
  partnerName: string;
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
};

export function GuestFormSheet({ open, form, onChange, ownerName, partnerName, saving, onSave, onClose }: GuestFormSheetProps) {
  const { dirty, requestClose, discardConfirm } = useDiscardConfirm(open, form, onClose);
  const set = (patch: Partial<GuestFormState>) => onChange({ ...form, ...patch });
  const setCompanion = (key: string, patch: Partial<Omit<CompanionDraft, "key">>) =>
    set({ companions: form.companions.map((row) => (row.key === key ? patchCompanion(row, patch) : row)) });

  return (
    <>
      <Sheet
      open={open}
      preventDismiss={dirty}
      onClose={requestClose}
      fullHeight
      testID="guest-form"
      header={
        <View style={styles.head}>
          {/* flex: на Android курсив у тісно виміряному тексті губить друге слово (QA-BUGS №13) */}
          <Text variant="heading" accessibilityRole="header" style={styles.flex}>
            {form.editingId ? "Редагувати гостя" : "Додати гостя"}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={requestClose}>
            <CloseIcon />
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button tone="ghost" size="m" fullWidth testID="guest-form-cancel" onPress={requestClose}>
              Скасувати
            </Button>
          </View>
          <View style={styles.action}>
            <Button
              tone="black"
              size="m"
              fullWidth
              loading={saving}
              loadingText="…"
              disabled={form.name.trim().length < 2}
              testID="guest-form-save"
              onPress={onSave}
            >
              Зберегти
            </Button>
          </View>
        </View>
      }
    >
      <SheetFormScroll
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <View style={styles.party}>
          <TextInput
            label="Ім'я і прізвище"
            placeholder="Наприклад: Ліля Василенко"
            value={form.name}
            onChangeText={(name) => set({ name })}
            autoCapitalize="words"
            textContentType="name"
            testID="guest-name"
          />

          {form.companions.map((row, index) => (
            <View key={row.key} style={styles.companion}>
              <View style={styles.companionLine}>
                <View style={styles.flex}>
                  <TextInput
                    label="Ім'я і прізвище"
                    placeholder="Ім'я"
                    accessibilityLabel={`Ім'я +1 ${index + 1}`}
                    value={row.name}
                    onChangeText={(name) => setCompanion(row.key, { name })}
                    autoCapitalize="words"
                    testID={`companion-name-${index}`}
                  />
                </View>
                {/* обгортка: капсула сама тулиться до початку (alignSelf), а рядок вирівнюємо по низу */}
                <View>
                  <ChoiceChips
                    label={`Вік +1 ${index + 1}`}
                    value={row.isChild ? "child" : "adult"}
                    options={AGE_OPTIONS}
                    onChange={(age) => setCompanion(row.key, { isChild: age === "child" })}
                    size="s"
                    testID={`companion-age-${index}`}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Видалити +1"
                  hitSlop={HIT_SLOP}
                  style={styles.remove}
                  onPress={() => set({ companions: form.companions.filter((c) => c.key !== row.key) })}
                >
                  <TrashIcon color={cabinet.error} />
                </Pressable>
              </View>
              {row.isChild ? (
                <Select<ChildNeed>
                  variant="field"
                  label="Посадка дитини"
                  fieldLabel="Посадка дитини"
                  value={row.childNeed ?? "kids_table"}
                  options={CHILD_NEED_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
                  onChange={(childNeed) => setCompanion(row.key, { childNeed })}
                />
              ) : null}
            </View>
          ))}

          <Pressable
            accessibilityRole="button"
            testID="guest-add-companion"
            style={styles.plusOne}
            onPress={() => set({ companions: [...form.companions, emptyCompanion()] })}
          >
            <AddCircleIcon />
            <Text variant="bodyStrong">Додати +1</Text>
          </Pressable>
        </View>

        <Select
          variant="field"
          label="Сторона нареченого чи нареченої"
          fieldLabel="Сторона нареченого чи нареченої"
          placeholder="Обрати сторону"
          value={form.side}
          options={[
            { value: "BRIDE", label: ownerName || "Наречена" },
            { value: "GROOM", label: partnerName || "Наречений" },
            { value: "BOTH", label: "Спільні" },
          ]}
          onChange={(side) => set({ side })}
          testID="guest-side"
        />

        <View style={styles.inviteBox}>
<FieldOnGreyContext.Provider value>
          <Text variant="boxTitle">ЗАПРОШЕННЯ</Text>
          <View style={styles.methodField}>
            <Text variant="boxLabel" color={cabinet.textMuted}>
              СПОСІБ ЗАПРОШЕННЯ
            </Text>
            <ChoiceChips
              label="Спосіб запрошення"
              scrollable
              value={form.method}
              options={INVITE_METHODS}
              onChange={(method) =>
                set(method === "meet" ? { method, inviteStatus: "invited", rsvpStatus: "YES" } : { method })
              }
              testID="guest-method"
            />
          </View>

          {usesPhoneMask(form.method) ? (
            <PhoneInput
              label={contactLabel(form.method)}
              value={form.phone}
              onChange={(phone) => set({ phone })}
              testID="guest-phone"
            />
          ) : (
            <TextInput
              label={contactLabel(form.method)}
              placeholder={contactPlaceholder(form.method)}
              value={form.phone}
              onChangeText={(phone) => set({ phone })}
              autoCapitalize="none"
              keyboardType={form.method === "email" ? "email-address" : "default"}
              testID="guest-contact"
            />
          )}

          <Select
            variant="field"
            label="Статус"
            fieldLabel="Статус"
            value={form.inviteStatus}
            options={[
              { value: "not_invited", label: "Не запрошено" },
              { value: "invited", label: "Запрошено" },
            ]}
            onChange={(inviteStatus) => set({ inviteStatus })}
            testID="guest-invite-status"
          />

          {form.inviteStatus === "invited" ? (
            <Field label="Результат запрошення">
              <View style={styles.rsvpList}>
                <RsvpRow
                  name={form.name.trim() || "Основний гість"}
                  value={form.rsvpStatus}
                  onChange={(rsvpStatus) => set({ rsvpStatus })}
                  testID="guest-rsvp"
                />
                {form.companions.map((row, index) => (
                  <RsvpRow
                    key={row.key}
                    name={row.name.trim() || `+1 #${index + 1}`}
                    value={row.rsvpStatus}
                    onChange={(rsvpStatus) => setCompanion(row.key, { rsvpStatus })}
                    testID={`companion-rsvp-${index}`}
                  />
                ))}
              </View>
            </Field>
          ) : null}
</FieldOnGreyContext.Provider>
        </View>
      </SheetFormScroll>
    </Sheet>
      {discardConfirm}
    </>
  );
}

function RsvpRow({
  name,
  value,
  onChange,
  testID,
}: {
  name: string;
  value: RsvpStatus;
  onChange: (value: RsvpStatus) => void;
  testID: string;
}) {
  const tone = RSVP_UI[value].tone;
  return (
    <View style={styles.rsvpRow}>
      <Text variant="bodyMedium" numberOfLines={1} style={styles.flex}>
        {name}
      </Text>
      <View style={styles.flex}>
        <Select
          variant="field"
          label={`Результат: ${name}`}
          value={value}
          options={RSVP_FORM_OPTIONS}
          onChange={onChange}
          valueColor={TONE_COLOR[tone]}
          startAdornment={<RsvpStatusIcon tone={tone} color={TONE_COLOR[tone]} />}
          testID={testID}
        />
      </View>
    </View>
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
  body: {
    gap: spacing.x3,
    padding: spacing.xl,
  },
  party: {
    gap: spacing.lg,
  },
  companion: {
    gap: spacing.md,
  },
  // .cabinet-guests-plus-line на мобілці: ім'я + вік + видалити в один рядок, gap 6
  companionLine: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  remove: {
    width: REMOVE_WIDTH,
    height: REMOVE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  plusOne: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    height: PLUS_ONE_HEIGHT,
    paddingLeft: spacing.xl,
    paddingRight: spacing.xxl,
    borderRadius: radii.pill,
    backgroundColor: brand.lime,
  },
  inviteBox: {
    gap: spacing.x3,
    padding: spacing.xl,
    borderRadius: radii.xxl,
    backgroundColor: cabinet.inviteBox,
  },
  methodField: {
    gap: spacing.lg,
  },
  rsvpList: {
    gap: spacing.ml,
  },
  rsvpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.ml,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  action: {
    flex: 1,
  },
});
