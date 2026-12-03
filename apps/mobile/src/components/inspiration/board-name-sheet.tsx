// «Додати / Перейменувати дошку» (BoardNameModal): на мобілці вебу — на весь екран.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { TextInput } from "@/ui/text-input";

type BoardNameSheetProps = {
  open: boolean;
  mode: "create" | "rename";
  initialTitle: string;
  saving: boolean;
  onClose: () => void;
  onSave: (title: string) => void;
};

export function BoardNameSheet({ open, mode, initialTitle, saving, onClose, onSave }: BoardNameSheetProps) {
  const [title, setTitle] = useState(initialTitle);
  const [wasOpen, setWasOpen] = useState(open);
  // Кожне відкриття починається з поточної назви.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setTitle(initialTitle);
  }

  const next = title.trim();
  const submit = () => {
    if (next && !saving) onSave(next);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      fullHeight
      testID="board-name-sheet"
      header={<SheetHead title={mode === "rename" ? "Перейменувати дошку" : "Додати дошку"} onClose={onClose} />}
      footer={<SheetActions saving={saving} saveDisabled={!next} testID="board-name" onCancel={onClose} onSave={submit} />}
    >
      <View style={styles.body}>
        <TextInput
          label="Назва дошки"
          size="m"
          value={title}
          onChangeText={setTitle}
          placeholder="Наприклад: Церемонія"
          maxLength={120}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={submit}
          testID="board-name-input"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
  },
});
