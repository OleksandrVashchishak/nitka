// Форма «Додати / Редагувати подію» (day-plan-event-modal.tsx, дровер) — шторка на всю висоту.
import { Keyboard, StyleSheet } from "react-native";

import { useDiscardConfirm } from "@/ui/use-discard-confirm";
import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { DAY_PLAN_DURATION_OPTIONS, formatDurationUk } from "@/lib/day-plan";
import { spacing } from "@/theme";
import { Select } from "@/ui/select";
import { Sheet, SheetFormScroll } from "@/ui/sheet";
import { TextInput } from "@/ui/text-input";
import { useSheetFocus } from "@/ui/use-sheet-focus";

import { canSaveEvent, type DayPlanForm } from "./day-plan";
import { TimeInput } from "./time-input";

type DayPlanFormSheetProps = {
  open: boolean;
  form: DayPlanForm;
  onChange: (form: DayPlanForm) => void;
  onSave: () => void;
  onClose: () => void;
};

export function DayPlanFormSheet({ open, form, onChange, onSave, onClose }: DayPlanFormSheetProps) {
  const { dirty, requestClose, discardConfirm } = useDiscardConfirm(open, form, onClose);
  // нова подія — одразу клавіатура на назві; редагування — без фокусу
  const titleRef = useSheetFocus(open && !form.editingId);
  const set = (patch: Partial<DayPlanForm>) => onChange({ ...form, ...patch });
  // Збережена тривалість може бути поза стандартним списком — показуємо і її.
  const standard: readonly number[] = DAY_PLAN_DURATION_OPTIONS;
  const durations = standard.includes(form.durationMin)
    ? standard
    : [...standard, form.durationMin].sort((a, b) => a - b);

  return (
    <>
      <Sheet
      open={open}
      preventDismiss={dirty}
      onClose={requestClose}
      fullHeight
      testID="day-plan-form"
      header={<SheetHead title={form.editingId ? "Редагувати подію" : "Додати подію"} onClose={requestClose} />}
      footer={
        <SheetActions
          saving={false}
          saveDisabled={!canSaveEvent(form)}
          testID="day-plan-form"
          onCancel={requestClose}
          onSave={onSave}
        />
      }
    >
      <SheetFormScroll
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <TextInput
          label="Назва дії"
          value={form.title}
          onChangeText={(title) => set({ title })}
          placeholder="Наприклад: Церемонія"
          ref={titleRef}
          returnKeyType="done"
          testID="day-plan-form-title"
        />
        <TimeInput label="Час" value={form.time} onChange={(time) => set({ time })} testID="day-plan-form-time" />
        <Select
          variant="field"
          label="Тривалість"
          fieldLabel="Тривалість"
          value={String(form.durationMin)}
          options={durations.map((m) => ({ value: String(m), label: formatDurationUk(m) }))}
          onChange={(value) => set({ durationMin: Number(value) })}
          onOpen={Keyboard.dismiss}
          scrollable
          testID="day-plan-form-duration"
        />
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
});
