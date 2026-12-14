// «Безпека і дані» (settings-security-panel.tsx на мобілці): експорт даних і видалення акаунта.
// Експорт у вебі завантажує файл, в апці — системне «Поділитися». «Активні сесії» не
// переносимо: API не віддає список пристроїв, а рядок «цей пристрій» лише дублював «Вийти».
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { DeleteAccountSheet } from "@/components/settings/delete-account-sheet";
import { runExport } from "@/components/settings/export-data";
import { EXPORT_ITEMS, type ExportId } from "@/components/settings/settings";
import { SettingsCard, SettingsRow, SettingsShell } from "@/components/settings/settings-ui";
import { useWedding } from "@/components/settings/use-settings";
import { CabinetNavIcon } from "@/icons/cabinet-nav-icon";
import { TrashIcon } from "@/icons/row-icons";
import { ShareNodesIcon } from "@/icons/inspiration-icons";
import { apiFetch } from "@/lib/client-api";
import { DELETE_ACCOUNT_SUMMARY } from "@/lib/delete-account";
import { useAuthStore } from "@/lib/auth-store";
import { haptics } from "@/lib/haptics";
import { getErrorMessage, toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

/** Кнопки 36×36 у рядках (.cabinet-settings-export-download) */
const ROW_BUTTON = 36;
/** .cabinet-settings-danger-btn: 195×45 */
const DANGER_BUTTON = { minWidth: 195, height: 45 };

export function SettingsSecurityScreen() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);
  const { data: wedding, isPending } = useWedding();
  const [exportBusy, setExportBusy] = useState<ExportId | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function onExport(id: ExportId, label: string) {
    if (exportBusy) return;
    setExportBusy(id);
    try {
      const count = await runExport(id);
      if (count === 0) toast.info(`${label}: поки порожньо`);
    } catch (err) {
      haptics.error();
      toast.error("Експорт не вдався", getErrorMessage(err));
    } finally {
      setExportBusy(null);
    }
  }

  async function confirmDelete(password: string) {
    if (!accessToken) throw new Error("Сесію завершено. Увійдіть знову");
    setDeleteBusy(true);
    try {
      // apiFetch: протухлий токен оновлюється сам, без мережі — «Немає звʼязку з сервером»,
      // невірний пароль — текст API під полем. silent: помилку показує шторка, не toast.
      const res = await apiFetch<{ ok: boolean } | null>("/api/auth/account", {
        method: "DELETE",
        body: JSON.stringify({ password }),
        silent: true,
      });
      // null — сесія вже недійсна (apiFetch сам вийшов на екран входу).
      if (!res?.ok) throw new Error("Сесію завершено. Увійдіть знову");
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
                    {busy ? <ActivityIndicator color={cabinet.text} /> : <ShareNodesIcon />}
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
          {DELETE_ACCOUNT_SUMMARY}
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

      <DeleteAccountSheet
        open={deleteOpen}
        wedding={wedding}
        loading={deleteBusy}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </SettingsShell>
  );
}

const styles = StyleSheet.create({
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
