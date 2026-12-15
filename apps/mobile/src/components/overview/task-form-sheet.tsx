// Форма задачі. Еталон — CabinetOverlay у couple-overview.tsx («Редагувати завдання») і
// couple-checklist-page.tsx («Додати / Редагувати завдання», з полем «Категорія»)
// (.cabinet-tasks-drawer на мобілці: на весь екран, кнопки стовпчиком «Зберегти» над «Скасувати»);
// тут — шторка на всю висоту. Назву шаблонної задачі змінити не можна (як у вебі).
import { Keyboard, StyleSheet, View } from "react-native";

import { PLAN_CATEGORY_OPTIONS, type FormCategory } from "@/components/checklist/checklist";
import { TaskResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { CloseIcon } from "@/icons/list-icons";
import {
  CABINET_CATEGORIES,
  type CabinetCategoryId,
} from "@/lib/cabinet-categories";
import type { TaskAssignee } from "@/lib/dashboard-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { DateInput } from "@/ui/date-input";
import { Select } from "@/ui/select";
import { useDiscardConfirm } from "@/ui/use-discard-confirm";
import { Sheet, SheetFormScroll, SheetStackedActions } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

import type { TaskEditForm } from "./overview-tasks";

const HIT_SLOP = 12;

const CATEGORY_OPTIONS: { value: CabinetCategoryId; label: string }[] =
  CABINET_CATEGORIES.map(({ id, label }) => ({
    value: id,
    label,
  }));

type TaskFormSheetProps = {
  open: boolean;
  /** Заголовок шторки; за замовчуванням «Редагувати завдання» */
  title?: string;
  /** Поле «Категорія» (Завдання) */
  withCategory?: boolean;
  /** Свої категорії (блоки розумного планування) замість категорій кабінету. */
  planCategory?: { value: FormCategory | ""; onChange: (value: FormCategory) => void };
  form: TaskEditForm;
  titleEditable: boolean;
  ownerName: string;
  partnerName: string;
  saving: boolean;
  onChange: (form: TaskEditForm) => void;
  onSave: () => void;
  onClose: () => void;
};

export function TaskFormSheet({
  open,
  title = "Редагувати завдання",
  withCategory = false,
  planCategory,
  form,
  titleEditable,
  ownerName,
  partnerName,
  saving,
  onChange,
  onSave,
  onClose,
}: TaskFormSheetProps) {
  const { dirty, requestClose, discardConfirm } = useDiscardConfirm(open, form, onClose);
  const set = (patch: Partial<TaskEditForm>) => onChange({ ...form, ...patch });
  const options: { value: TaskAssignee; label: string }[] = [
    { value: "none", label: "Ніхто" },
    { value: "owner", label: ownerName },
    { value: "partner", label: partnerName },
    { value: "both", label: "Обоє" },
    { value: "other", label: "Хтось інший" },
  ];

  return (
    <>
      <Sheet
      open={open}
      preventDismiss={dirty}
      onClose={requestClose}
      fullHeight
      testID="task-form"
      header={
        <View style={styles.head}>
          {/* flex: на Android курсив у тісно виміряному тексті губить друге слово (QA-BUGS №13) */}
          <Text variant="heading" accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Закрити"
            hitSlop={HIT_SLOP}
            onPress={requestClose}
          >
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
            disabled={!form.title.trim()}
            testID="task-form-save"
            onPress={onSave}
          >
            Зберегти
          </Button>
          <Button
            tone="ghost"
            size="m"
            fullWidth
            testID="task-form-cancel"
            onPress={requestClose}
          >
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
          label="Назва завдання"
          value={form.title}
          onChangeText={(title) => set({ title })}
          placeholder="Наприклад, Замовити весільний торт"
          editable={titleEditable}
          testID="task-form-title"
        />
        <DateInput
          label="Дедлайн"
          value={form.due}
          onChange={(due) => set({ due })}
          placeholder="Оберіть дату"
          testID="task-form-due"
        />
        {withCategory && planCategory ? (
          <Select
            variant="field"
            label="Категорія"
            fieldLabel="Категорія"
            value={planCategory.value}
            options={PLAN_CATEGORY_OPTIONS}
            placeholder="Обрати категорію"
            onChange={planCategory.onChange}
            onOpen={Keyboard.dismiss}
            testID="task-form-category"
          />
        ) : null}
        {withCategory && !planCategory ? (
          <Select
            variant="field"
            label="Категорія"
            fieldLabel="Категорія"
            value={form.category}
            options={CATEGORY_OPTIONS}
            placeholder="Обрати категорію"
            onChange={(category) => set({ category })}
            onOpen={Keyboard.dismiss}
            testID="task-form-category"
          />
        ) : null}
        <Select
          variant="field"
          label="Відповідальний"
          fieldLabel="Відповідальний"
          value={form.who}
          options={options}
          onChange={(who) => set({ who })}
          startAdornment={
            form.who === "none" ? undefined : (
              <TaskResponsibleAvatar
                who={form.who}
                ownerName={ownerName}
                partnerName={partnerName}
                otherName={form.otherName}
              />
            )
          }
          onOpen={Keyboard.dismiss}
          testID="task-form-who"
        />
        {form.who === "other" ? (
          <TextInput
            label="Вкажіть відповідального"
            placeholder="Напишіть відповідального"
            value={form.otherName}
            onChangeText={(otherName) => set({ otherName })}
            maxLength={80}
            testID="task-form-other"
          />
        ) : null}
      </SheetFormScroll>
    </Sheet>
      {discardConfirm}
    </>
  );
}

const styles = StyleSheet.create({
  title: {
    flex: 1,
  },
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
    gap: spacing.xxl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
});
