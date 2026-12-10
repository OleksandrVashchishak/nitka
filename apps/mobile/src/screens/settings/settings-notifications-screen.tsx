// «Сповіщення» (Figma «Settings / Сповіщення», 1871:11070): про що сповіщати — шість тем
// з API (notification-catalog.ts), частота нагадувань про завдання і канали.
// «Дії партнера» — лише коли партнер приєднався. Push-перемикач повернеться разом
// із пушами (PLAN.md, крок 2.8): поки апка не реєструє push-токен, він нічого не вмикав би.
// Системні сповіщення (партнер приєднався / відхилив) приходять завжди — тут їх нема.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import {
  applyPrefsPatch,
  DEFAULT_NOTIFICATION_PREFS,
  notificationsIntro,
  notificationTopics,
  TASK_FREQUENCIES,
  type NotificationPrefs,
  type NotificationPrefsPatch,
  type NotificationTopic,
} from "@/components/settings/notification-prefs";
import { SettingsCard, SettingsRow, SettingsShell, SettingsToggle } from "@/components/settings/settings-ui";
import { NOTIFICATION_ICONS } from "@/icons/notification-icons";
import { HeartIcon, MailIcon, SettingsBellIcon } from "@/icons/settings-icons";
import { apiFetch } from "@/lib/client-api";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Text } from "@/ui/text";

// Той самий ключ, що й у стрічці сповіщень (там з prefs береться імʼя партнера).
const prefsKey = ["notifications", "prefs"] as const;

const TOPIC_ICONS: Record<NotificationTopic, ReactNode> = {
  tasks: NOTIFICATION_ICONS.deadline,
  guests: NOTIFICATION_ICONS.guests,
  partnerActivity: <HeartIcon />,
  invitationAndDayPlan: NOTIFICATION_ICONS.site,
  milestones: NOTIFICATION_ICONS.dayplan,
  tips: NOTIFICATION_ICONS.tip,
};

function getPrefs() {
  return apiFetch<NotificationPrefs>("/api/notifications/prefs", { silent: true });
}

function updatePrefs(patch: NotificationPrefsPatch) {
  return apiFetch<NotificationPrefs>("/api/notifications/prefs", { method: "PATCH", body: JSON.stringify(patch) });
}

export function SettingsNotificationsScreen() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch, isRefetching } = useQuery({ queryKey: prefsKey, queryFn: getPrefs });
  // Як у вебі: перемикач міняється одразу, при помилці повертається назад.
  const update = useMutation({
    mutationFn: updatePrefs,
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: prefsKey });
      const prev = queryClient.getQueryData<NotificationPrefs>(prefsKey);
      if (prev) queryClient.setQueryData<NotificationPrefs>(prefsKey, applyPrefsPatch(prev, patch));
      return { prev };
    },
    onError: (_err, _patch, context) => {
      haptics.error(); // тост помилки показує client-api
      if (context?.prev) queryClient.setQueryData(prefsKey, context.prev);
    },
    onSuccess: (saved) => queryClient.setQueryData(prefsKey, saved),
  });

  // Не завантажилось — показуємо значення за замовчуванням, але перемикати не даємо.
  const prefs = data ?? DEFAULT_NOTIFICATION_PREFS;

  return (
    <SettingsShell
      title="Сповіщення"
      testID="screen-settings-notifications"
      loading={isPending}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      <Text color={cabinet.textSubtle} testID="settings-notifications-intro">
        {notificationsIntro(prefs)}
      </Text>

      <SettingsCard title="Про що сповіщати" list>
        <View style={styles.list}>
          {notificationTopics(prefs).map((topic) => (
            <SettingsRow
              key={topic.key}
              icon={TOPIC_ICONS[topic.key]}
              label={topic.label}
              description={topic.description}
              end={
                <SettingsToggle
                  value={prefs[topic.key]}
                  label={topic.label}
                  disabled={isError}
                  testID={`settings-topic-${topic.key}`}
                  onChange={(value) => update.mutate({ [topic.key]: value })}
                />
              }
            >
              {topic.key === "tasks" && prefs.tasks ? (
                <View style={styles.frequency}>
                  <Text variant="labelS">Частота нагадувань</Text>
                  <RadioGroup label="Частота нагадувань">
                    {TASK_FREQUENCIES.map((option) => (
                      <RadioOption
                        key={option.key}
                        selected={prefs.taskFrequency === option.key}
                        description={option.description}
                        disabled={isError}
                        testID={`settings-frequency-${option.key}`}
                        onSelect={() => {
                          if (prefs.taskFrequency !== option.key) update.mutate({ taskFrequency: option.key });
                        }}
                      >
                        {option.label}
                      </RadioOption>
                    ))}
                  </RadioGroup>
                </View>
              ) : null}
            </SettingsRow>
          ))}
        </View>
      </SettingsCard>

      <SettingsCard title="Канали сповіщень" list>
        <View style={styles.list}>
          <SettingsRow
            icon={<SettingsBellIcon />}
            label="У застосунку"
            description="Завжди ввімкнено — про що саме, оберіть вище"
            end={
              <View style={styles.badge}>
                <Text variant="seatPlanBadge" color={brand.wine}>
                  Завжди
                </Text>
              </View>
            }
          />
          <SettingsRow
            icon={<MailIcon />}
            label="Email"
            description="Лише найважливіше і не частіше ніж раз на кілька днів"
            end={
              <SettingsToggle
                value={prefs.channels.email}
                label="Email"
                disabled={isError}
                testID="settings-channel-email"
                onChange={(value) => update.mutate({ email: value })}
              />
            }
          />
        </View>
      </SettingsCard>
    </SettingsShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.lg, // .cabinet-settings-notif-list
  },
  frequency: {
    gap: spacing.md,
  },
  badge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: brand.lime,
  },
});
