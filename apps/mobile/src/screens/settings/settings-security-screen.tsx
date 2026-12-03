// «Безпека і дані» (settings-security-panel.tsx на мобілці): активні сесії, експорт даних,
// видалення акаунта. Експорт у вебі завантажує файл, в апці — системне «Поділитися».
import { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from "react-native";

import { DeleteAccountSheet } from "@/components/settings/delete-account-sheet";
import { runExport } from "@/components/settings/export-data";
import { EXPORT_ITEMS, isWeddingOwner, type ExportId } from "@/components/settings/settings";
import { SettingsCard, SettingsRow, SettingsShell } from "@/components/settings/settings-ui";
import { useWedding } from "@/components/settings/use-settings";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { TrashIcon } from "@/icons/row-icons";
import { DownloadIcon } from "@/icons/settings-icons";
import { deleteAccountRequest } from "@/lib/auth-api";
import { useAuthStore } from "@/lib/auth-store";
import { haptics } from "@/lib/haptics";
import { getErrorMessage, toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { Text } from "@/ui/text";

/** .cabinet-settings-session-avatar */
const AVATAR = 32;
/** Кнопки 36×36 у рядках (.cabinet-settings-session-revoke, -export-download) */
const ROW_BUTTON = 36;
/** .cabinet-settings-session-row */
const SESSION_MIN = 58;
/** .cabinet-settings-danger-btn: 195×45 */
const DANGER_BUTTON = { minWidth: 195, height: 45 };

/** У вебі — браузер і ОС з user agent («Chrome (macOS)»), тут — сама апка. */
const DEVICE_LABEL = `Застосунок (${Platform.OS === "ios" ? "iOS" : "Android"})`;

export function SettingsSecurityScreen() {
  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const logout = useAuthStore((state) => state.logout);
  const setSession = useAuthStore((state) => state.setSession);
  const { data: wedding, isPending } = useWedding();
  const [exportBusy, setExportBusy] = useState<ExportId | null>(null);
  const [revokeOpen, setRevokeOpen] = useState(false);
  const [revokeBusy, setRevokeBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const initial = ((user?.name ?? "").trim().charAt(0) || "Я").toUpperCase();

  async function onExport(id: ExportId, label: string) {
    if (exportBusy) return;
    setExportBusy(id);
    try {
      const count = await runExport(id);
      if (count === 0) toast.info(`${label} (порожньо)`);
    } catch (err) {
      haptics.error();
      toast.error("Експорт не вдався", getErrorMessage(err));
    } finally {
      setExportBusy(null);
    }
  }

  async function confirmRevoke() {
    setRevokeBusy(true);
    await logout();
  }

  async function confirmDelete(password: string) {
    if (!accessToken) throw new Error("Сесію завершено. Увійди знову");
    setDeleteBusy(true);
    try {
      await deleteAccountRequest(accessToken, { password });
      haptics.success();
      setSession({ user: null, accessToken: null, refreshToken: null });
      toast.success("Акаунт видалено");
    } catch (err) {
      haptics.error();
      throw err;
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <SettingsShell title="Безпека і дані" testID="screen-settings-security" loading={isPending}>
      <SettingsCard title="Активні сесії" list>
        <View style={[styles.sessionRow]}>
          <View style={styles.avatar}>
            <Text variant="label">{initial}</Text>
          </View>
          <View style={styles.flex}>
            <Text variant="labelM">{DEVICE_LABEL}</Text>
            <Text variant="small" color={cabinet.textSubtle}>
              Зараз
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Завершити сесію ${DEVICE_LABEL}`}
            testID="settings-session-revoke"
            onPress={() => setRevokeOpen(true)}
            style={({ pressed }) => [styles.rowButton, pressed && styles.rowButtonPressed]}
          >
            <TrashIcon color={brand.blaze} />
          </Pressable>
        </View>
      </SettingsCard>

      <SettingsCard title="Експорт даних" list>
        <View style={styles.list}>
          {EXPORT_ITEMS.map((item) => {
            const busy = exportBusy === item.id;
            return (
              <SettingsRow
                key={item.id}
                style={styles.exportRow}
                icon={<CabinetNavIcon name={item.icon} size={20} />}
                label={item.label}
                end={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={busy ? `Готуємо ${item.label}` : `Поділитися ${item.label}`}
                    accessibilityState={{ busy, disabled: Boolean(exportBusy) }}
                    disabled={Boolean(exportBusy)}
                    testID={`settings-export-${item.id}`}
                    onPress={() => void onExport(item.id, item.label)}
                    style={({ pressed }) => [
                      styles.rowButton,
                      pressed && styles.rowButtonPressed,
                      exportBusy && !busy && styles.disabled,
                    ]}
                  >
                    {busy ? <ActivityIndicator color={cabinet.text} /> : <DownloadIcon />}
                  </Pressable>
                }
              />
            );
          })}
        </View>
      </SettingsCard>

      <View style={styles.danger} testID="settings-danger">
        <View style={styles.dangerHead}>
          <TrashIcon />
          <Text variant="ctaTitle" accessibilityRole="header">
            Видалення акаунта
          </Text>
        </View>
        <Text color={cabinet.textSubtle} style={styles.dangerText}>
          Видалення акаунта призведе до повного знищення всіх даних, включно з архівами.
        </Text>
        <Pressable
          accessibilityRole="button"
          testID="settings-delete-account"
          onPress={() => setDeleteOpen(true)}
          style={({ pressed }) => [styles.dangerButton, pressed && styles.dangerButtonPressed]}
        >
          <Text variant="buttonM" color={brand.blaze}>
            Видалити акаунт
          </Text>
        </Pressable>
      </View>

      <ConfirmSheet
        open={revokeOpen}
        title="Вийти з акаунту?"
        description="Ви впевнені, що хочете вийти з акаунту?"
        confirmLabel="Так, вийти"
        loading={revokeBusy}
        onClose={() => setRevokeOpen(false)}
        onConfirm={() => void confirmRevoke()}
      />
      <DeleteAccountSheet
        open={deleteOpen}
        isOwner={isWeddingOwner(wedding)}
        loading={deleteBusy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </SettingsShell>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: spacing.xs,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
    minHeight: SESSION_MIN,
    paddingVertical: 13, // .cabinet-settings-session-row: padding 13px 16px
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: cabinet.settingsRow,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  rowButton: {
    width: ROW_BUTTON,
    height: ROW_BUTTON,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
  rowButtonPressed: {
    backgroundColor: cabinet.pressOverlay,
  },
  disabled: {
    opacity: 0.45,
  },
  list: {
    gap: spacing.md,
  },
  exportRow: {
    minHeight: 40,
    paddingVertical: spacing.xxs, // кнопка 36 + 2×2 = 40, як 10px паддінгу навколо іконки 20
    paddingHorizontal: spacing.lg,
    borderRadius: 0, // .cabinet-settings-export-list: без заокруглень
  },
  danger: {
    gap: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: cabinet.settingsDanger,
  },
  dangerHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  dangerText: {
    lineHeight: 20,
  },
  dangerButton: {
    alignSelf: "flex-start",
    minWidth: DANGER_BUTTON.minWidth,
    height: DANGER_BUTTON.height,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: brand.blaze,
    borderRadius: radii.pill,
    backgroundColor: cabinet.settingsDanger,
  },
  dangerButtonPressed: {
    backgroundColor: cabinet.settingsDangerPressed,
  },
});
