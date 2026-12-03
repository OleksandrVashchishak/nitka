// «Профіль» (settings-profile-panel.tsx на мобілці): «Особисті дані», «Зміна пароля»,
// «Запрошення партнера». Поля роду «наречена / наречений» у вебі поки немає — тут теж.
import { PartnerCard, PasswordCard, PersonalCard } from "@/components/settings/profile-cards";
import { SettingsShell } from "@/components/settings/settings-ui";
import { useWedding } from "@/components/settings/use-settings";

export function SettingsProfileScreen() {
  const { data: wedding, isPending, refetch, isRefetching } = useWedding();
  return (
    <SettingsShell
      title="Профіль"
      testID="screen-settings-profile"
      loading={isPending}
      refreshing={isRefetching}
      onRefresh={() => void refetch()}
    >
      <PersonalCard wedding={wedding} />
      <PasswordCard />
      <PartnerCard wedding={wedding} />
    </SettingsShell>
  );
}
