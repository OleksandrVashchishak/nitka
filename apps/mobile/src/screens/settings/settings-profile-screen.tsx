// «Профіль» (settings-profile-panel.tsx на мобілці): «Особисті дані», «Змінити пароль»
// (рядок → шторка, бо пароль міняють рідко), «Запрошення партнера».
// Поля роду «наречена / наречений» у вебі поки немає — тут теж.
import { useState } from "react";

import { PasswordSheet } from "@/components/settings/password-sheet";
import { PartnerCard, PersonalCard } from "@/components/settings/profile-cards";
import { SettingsLinkRow, SettingsShell } from "@/components/settings/settings-ui";
import { useWedding } from "@/components/settings/use-settings";

export function SettingsProfileScreen() {
  const { data: wedding, isPending, refetch, isRefetching } = useWedding();
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <SettingsShell
      title="Профіль"
      testID="screen-settings-profile"
      loading={isPending}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      <PersonalCard wedding={wedding} />
      <SettingsLinkRow label="Змінити пароль" testID="settings-password-open" onPress={() => setPasswordOpen(true)} />
      <PartnerCard wedding={wedding} />
      <PasswordSheet open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </SettingsShell>
  );
}
