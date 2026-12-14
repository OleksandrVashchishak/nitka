// «Видалити акаунт» (settings-delete-account-modal.tsx): у вебі модалка по центру, в апці — шторка
// з паролем. Вимога App Store: акаунт можна видалити з самої апки.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { deleteAccountDescription } from "@/lib/delete-account";
import type { Wedding } from "@/lib/dashboard-api";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";


type Props = {
  open: boolean;
  wedding: Wedding | null | undefined;
  loading: boolean;
  onClose: () => void;
  /** Кидає помилку з текстом від API — показуємо під полем */
  onConfirm: (password: string) => Promise<void>;
};

export function DeleteAccountSheet({ open, wedding, loading, onClose, onConfirm }: Props) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  // Кожне відкриття — з порожнім полем.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setPassword("");
      setError(null);
    }
  }

  async function confirm() {
    setError(null);
    if (!password.trim()) {
      setError("Введіть пароль");
      return;
    }
    try {
      await onConfirm(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося видалити");
    }
  }

  return (
    <Sheet open={open} onClose={loading ? () => undefined : onClose} testID="delete-account-sheet">
      <View style={styles.body}>
        <Text variant="heading" accessibilityRole="header">
          Видалити акаунт
        </Text>
        <Text color={cabinet.textSubtle}>{deleteAccountDescription(wedding)}</Text>
        <TextInput
          label="Пароль"
          size="m"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(null); // стара помилка зникає, щойно поле змінили
          }}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="done"
          onSubmitEditing={() => void confirm()}
          editable={!loading}
          testID="delete-account-password"
        />
        {error ? (
          <Text color={cabinet.textSubtle} accessibilityRole="alert" testID="delete-account-error">
            {error}
          </Text>
        ) : null}
        <View style={styles.actions}>
          <Button tone="ink" size="m" fullWidth loading={loading} loadingText="…" testID="delete-account-confirm" onPress={() => void confirm()}>
            Видалити акаунт
          </Button>
          <Button tone="ghost" size="m" fullWidth disabled={loading} testID="delete-account-cancel" onPress={onClose}>
            Скасувати
          </Button>
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.md,
  },
  actions: {
    gap: spacing.lg,
    marginTop: spacing.lg,
  },
});
