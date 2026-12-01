// «Редагувати завдання» з Огляду. Еталон — CabinetOverlay у couple-overview.tsx
// (.cabinet-tasks-drawer на мобілці: на весь екран, кнопки стовпчиком «Зберегти» над «Скасувати»);
// тут — шторка на всю висоту. Назву шаблонної задачі змінити не можна (як у вебі).
import { Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { ResponsibleAvatar, TaskResponsibleAvatar } from "@/components/cabinet/responsible-avatar";
import { CloseIcon } from "@/icons/list-icons";
import type { TaskAssignee } from "@/lib/dashboard-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { DateInput } from "@/ui/date-input";
import { Select } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import type { TaskEditForm } from "./overview-tasks";

const HIT_SLOP = 12;
const ACTIONS_GAP = 10;

type TaskFormSheetProps = {
  open: boolean;
  form: TaskEditForm;
  titleEditable: boolean;
  ownerName: string;
  partnerName: string;
  saving: boolean;
  onChange: (form: TaskEditForm) => void;
  onSave: () => void;
  onClose: () => void;
};

export function TaskFormSheet({ open, form, titleEditable, ownerName, partnerName, saving, onChange, onSave, onClose }: TaskFormSheetProps) {
  const set = (patch: Partial<TaskEditForm>) => onChange({ ...form, ...patch });
  const options: { value: TaskAssignee; label: string }[] = [
    { value: "none", label: "Ніхто" },
    { value: "owner", label: ownerName },
    { value: "partner", label: partnerName },
    { value: "both", label: "Обоє" },
    { value: "other", label: "Хтось інший" },
  ];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      fullHeight
      testID="task-form"
      header={
        <View style={styles.head}>
          <Text variant="heading" accessibilityRole="header">
            Редагувати завдання
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
            <CloseIcon />
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.actions}>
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
          <Button tone="ghost" size="m" fullWidth testID="task-form-cancel" onPress={onClose}>
            Скасувати
          </Button>
        </View>
      }
    >
      <KeyboardAwareScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" bottomOffset={spacing.x5}>
        <TextInput
          label="Назва завдання"
          value={form.title}
          onChangeText={(title) => set({ title })}
          editable={titleEditable}
          testID="task-form-title"
        />
        <DateInput label="Дедлайн" value={form.due} onChange={(due) => set({ due })} placeholder="Оберіть дату" testID="task-form-due" />
        <Select
          variant="field"
          label="Відповідальний"
          fieldLabel="Відповідальний"
          value={form.who}
          options={options}
          onChange={(who) => set({ who })}
          startAdornment={
            form.who === "none" ? (
              <ResponsibleAvatar tone="none" letter="—" />
            ) : (
              <TaskResponsibleAvatar who={form.who} ownerName={ownerName} partnerName={partnerName} otherName={form.otherName} />
            )
          }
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
      </KeyboardAwareScrollView>
    </Sheet>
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
    gap: spacing.xxl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  actions: {
    gap: ACTIONS_GAP,
  },
});
