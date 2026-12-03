// Картки «Профілю»: settings-personal-card.tsx, settings-password-card.tsx, settings-partner-card.tsx.
import { useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";

import { BadgeCheckIcon } from "@/icons/settings-icons";
import { TrashIcon } from "@/icons/row-icons";
import { changePasswordRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { createPartnerInvite, removePartner, type Wedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { getErrorMessage, toast } from "@/lib/toast";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { WeddingDateField } from "./wedding-date-field";
import { partnerState, passwordError, profileName } from "./settings";
import { SettingsCard, SettingsFields } from "./settings-ui";
import { useRefreshWedding, useWeddingPatch } from "./use-settings";

/** .cabinet-settings-partner-delete */
const DELETE_SIZE = 36;

export function PersonalCard({ wedding }: { wedding: Wedding | null | undefined }) {
  const user = useAuthStore((state) => state.user);
  const saved = profileName(wedding, user?.name ?? "");
  const [name, setName] = useState(saved);
  const patch = useWeddingPatch();

  // Як onNameBlur у вебі: зберігаємо, коли поле втратило фокус і ім'я змінилось.
  function onBlur() {
    const next = name.trim();
    if (!next || next === saved.trim()) {
      setName(saved);
      return;
    }
    patch.mutate({ patch: { partnerOneName: next }, success: "Імʼя збережено" }, { onError: () => setName(saved) });
  }

  return (
    <SettingsCard title="Особисті дані" testID="settings-personal">
      <SettingsFields>
        <TextInput
          label="Ім'я"
          size="m"
          value={name}
          onChangeText={setName}
          onBlur={onBlur}
          placeholder="Анна"
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          returnKeyType="done"
          editable={!patch.isPending}
          testID="settings-name"
        />
        <TextInput
          label="Email"
          size="m"
          value={user?.email ?? ""}
          editable={false}
          placeholder="anna@example.com"
          testID="settings-email"
        />
        <WeddingDateField />
      </SettingsFields>
    </SettingsCard>
  );
}

export function PasswordCard() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      haptics.success();
      toast.success("Пароль змінено");
    } catch (err) {
      haptics.error();
      toast.error(getErrorMessage(err, "Не змінено пароль"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingsCard title="Зміна пароля" testID="settings-password">
      <SettingsFields>
        <TextInput
          label="Поточний пароль"
          size="m"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          editable={!busy}
          testID="settings-password-current"
        />
        <TextInput
          label="Новий пароль"
          size="m"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Введіть новий пароль"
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
        <Button tone="ghost" size="m" fullWidth loading={busy} testID="settings-password-submit" onPress={() => void submit()}>
          Змінити пароль
        </Button>
      </SettingsFields>
    </SettingsCard>
  );
}

export function PartnerCard({ wedding }: { wedding: Wedding | null | undefined }) {
  const partner = partnerState(wedding);
  const patch = useWeddingPatch();
  const refresh = useRefreshWedding();
  const [name, setName] = useState(partner.name);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // У вебі — посилання в буфер обміну, в апці — системне «Поділитися» (як банер на Огляді).
  async function invite() {
    const partnerName = name.trim();
    if (!partnerName) return;
    setBusy(true);
    try {
      if (partnerName !== (wedding?.partnerTwoName ?? "").trim()) {
        await patch.mutateAsync({ patch: { partnerTwoName: partnerName } });
      }
      const link = await createPartnerInvite(email.trim() || undefined);
      if (link.emailed) toast.success("Лист із запрошенням надіслано", "Запрошення діятиме 14 днів");
      await Share.share({ message: siteUrl(link.path) });
    } catch {
      haptics.error(); // тост помилки показує client-api
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      const updated = await removePartner();
      refresh(updated);
      setName(updated.partnerTwoName ?? "");
      setConfirmOpen(false);
      haptics.success();
      toast.success("Партнера видалено");
    } catch (err) {
      haptics.error();
      toast.error(getErrorMessage(err, "Не видалено партнера")); // removePartner мовчить сам
    } finally {
      setBusy(false);
    }
  }

  return (
    <SettingsCard title="Запрошення партнера" testID="settings-partner">
      {partner.status === "confirmed" ? (
        <View style={styles.partnerRow} testID="settings-partner-confirmed">
          <View style={styles.partnerInfo}>
            <Text variant="label">{partner.name}</Text>
            <Text variant="small" color={cabinet.textSubtle}>
              {partner.email}
            </Text>
            <View style={styles.badge}>
              <BadgeCheckIcon color={cabinet.settingsBadgeOkText} />
              <Text variant="badge" color={cabinet.settingsBadgeOkText}>
                Підтверджено
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Видалити партнера"
            disabled={busy}
            testID="settings-partner-remove"
            onPress={() => setConfirmOpen(true)}
            style={({ pressed }) => [styles.delete, pressed && styles.deletePressed]}
          >
            <TrashIcon size={16} color={cabinet.settingsDelete} />
          </Pressable>
        </View>
      ) : (
        <SettingsFields>
          <TextInput
            label="Ім'я партнера"
            size="m"
            value={name}
            onChangeText={setName}
            placeholder="Роман"
            autoCapitalize="words"
            editable={!busy}
            testID="settings-partner-name"
          />
          <TextInput
            label="Email партнера"
            size="m"
            value={email}
            onChangeText={setEmail}
            placeholder="name@example.com"
            hint="Необов'язково — надішлемо лист із запрошенням"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            editable={!busy}
            testID="settings-partner-email"
          />
          <Button
            tone="ink"
            size="m"
            fullWidth
            loading={busy}
            disabled={!name.trim()}
            testID="settings-partner-invite"
            onPress={() => void invite()}
          >
            Поділитися запрошенням
          </Button>
        </SettingsFields>
      )}

      <ConfirmSheet
        open={confirmOpen}
        title="Видалити партнера?"
        description="Партнер втратить доступ до вашого весілля. Цю дію не можна скасувати."
        loading={busy}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void remove()}
      />
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  partnerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: cabinet.settingsPartnerRow,
  },
  partnerInfo: {
    flex: 1,
    gap: spacing.md,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.x4,
    backgroundColor: cabinet.settingsBadgeOk,
  },
  delete: {
    width: DELETE_SIZE,
    height: DELETE_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
  deletePressed: {
    backgroundColor: cabinet.pressOverlay,
  },
});
