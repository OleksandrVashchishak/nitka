// «Змінити пароль» (settings-password-card.tsx вебу): у вебі — картка з трьома полями
// на сторінці профілю, в апці — рядок у Профілі, який відкриває цю шторку.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { changePasswordRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { haptics } from "@/lib/haptics";
import { getErrorMessage, toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { passwordError } from "./settings";

type PasswordSheetProps = { open: boolean; onClose: () => void };

export function PasswordSheet({ open, onClose }: PasswordSheetProps) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  // Кожне відкриття — з порожніми полями.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setError(null);
    }
  }

  const close = () => {
    if (!busy) onClose();
  };

  async function submit() {
    const invalid = passwordError({ currentPassword, newPassword, confirmPassword });
    setError(invalid);
    if (invalid) {
      haptics.error();
      return;
    }
    if (!accessToken) {
      toast.error("Сесію завершено", "Увійди знову");
      return;
    }
    setBusy(true);
    try {
      const data = await changePasswordRequest(accessToken, { currentPassword, newPassword });
      setSession({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      haptics.success();
      toast.success("Пароль змінено");
      onClose();
    } catch (err) {
      haptics.error();
      toast.error(getErrorMessage(err, "Не змінено пароль"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      fullHeight
      testID="password-sheet"
      header={<SheetHead title="Змінити пароль" testID="settings-password" onClose={close} />}
      footer={
        <SheetActions
          saving={busy}
          loadingText="Зберігаємо…"
          saveDisabled={!currentPassword || !newPassword || !confirmPassword}
          testID="settings-password"
          onCancel={close}
          onSave={() => void submit()}
        />
      }
    >
      <View style={styles.body}>
        <TextInput
          label="Поточний пароль"
          size="m"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          autoFocus
          editable={!busy}
          testID="settings-password-current"
        />
        <TextInput
          label="Новий пароль"
          size="m"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Щонайменше 8 символів"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!busy}
          testID="settings-password-new"
        />
        <TextInput
          label="Підтвердження пароля"
          size="m"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Повторіть пароль"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => void submit()}
          editable={!busy}
          testID="settings-password-confirm"
        />
        {error ? (
          <Text color={cabinet.textSubtle} accessibilityRole="alert" testID="settings-password-error">
            {error}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
  },
});
