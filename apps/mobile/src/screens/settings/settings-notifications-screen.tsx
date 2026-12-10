// «Сповіщення» (settings-notifications-panel.tsx): поки що лише «Канали сповіщень».
// Картку «Типи подій» не переносимо: веб шле старі ключі (guestRsvp…), а API їх уже
// відхиляє (нова форма prefs — PLAN.md, «Відкриті питання»). push / email API приймає,
// а читати їх треба з `channels` — тому тут свій тип замість NotificationPrefs вебу.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";

import { SettingsCard, SettingsRow, SettingsShell, SettingsToggle } from "@/components/settings/settings-ui";
import { MailIcon } from "@/icons/settings-icons";
import { apiFetch } from "@/lib/client-api";
import { haptics } from "@/lib/haptics";
import { spacing } from "@/theme";

type Channel = "push" | "email";
type ChannelPrefs = { channels: Record<Channel, boolean> };

const prefsKey = ["notifications", "prefs"] as const;

// Push-перемикач повернеться разом із пушами (PLAN.md, крок 2.8): поки апка не
// реєструє push-токен, він нічого не вмикав би.
const CHANNELS: { key: Channel; label: string; icon: typeof MailIcon }[] = [
  { key: "email", label: "Email-повідомлення", icon: MailIcon },
];

function getPrefs() {
  return apiFetch<ChannelPrefs>("/api/notifications/prefs", { silent: true });
}

function updateChannel(key: Channel, value: boolean) {
  return apiFetch<ChannelPrefs>("/api/notifications/prefs", {
    method: "PATCH",
    body: JSON.stringify({ [key]: value }),
  });
}

export function SettingsNotificationsScreen() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch, isRefetching } = useQuery({ queryKey: prefsKey, queryFn: getPrefs });
  // Як у вебі: перемикач міняється одразу, при помилці повертається назад.
  const update = useMutation({
    mutationFn: (input: { key: Channel; value: boolean }) => updateChannel(input.key, input.value),
    onMutate: async ({ key, value }) => {
      await queryClient.cancelQueries({ queryKey: prefsKey });
      const prev = queryClient.getQueryData<ChannelPrefs>(prefsKey);
      if (prev) queryClient.setQueryData<ChannelPrefs>(prefsKey, { ...prev, channels: { ...prev.channels, [key]: value } });
      return { prev };
    },
    onError: (_err, _input, context) => {
      haptics.error(); // тост помилки показує client-api
      if (context?.prev) queryClient.setQueryData(prefsKey, context.prev);
    },
    onSuccess: (saved) => queryClient.setQueryData(prefsKey, saved),
  });

  // Не завантажилось — показуємо значення за замовчуванням вебу, але перемикати не даємо.
  const channels = data?.channels ?? { push: true, email: true };

  return (
    <SettingsShell
      title="Сповіщення"
      testID="screen-settings-notifications"
      loading={isPending}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      <SettingsCard title="Канали сповіщень" list>
        <View style={styles.list}>
          {CHANNELS.map(({ key, label, icon: Icon }) => (
            <SettingsRow
              key={key}
              icon={<Icon />}
              label={label}
              end={
                <SettingsToggle
                  value={channels[key]}
                  label={label}
                  disabled={isError}
                  testID={`settings-channel-${key}`}
                  onChange={(value) => update.mutate({ key, value })}
                />
              }
            />
          ))}
        </View>
      </SettingsCard>
    </SettingsShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.lg, // .cabinet-settings-notif-list
  },
});
