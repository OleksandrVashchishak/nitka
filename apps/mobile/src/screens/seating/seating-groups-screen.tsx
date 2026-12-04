// «Редагувати групи» (seating-groups-modal.tsx; на мобілці вебу — на весь екран) — екран стека
// над «Розсадкою», як візард. Групи, призначення гостей і «Від’єднати»; «Додати» зберігає
// чернетку без перезбору плану: план лишається, змінюються кольори груп і ланцюжки.
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { guestsQueryKey } from "@/components/guests/query-keys";
import { GroupsEditor } from "@/components/seating/groups-editor";
import { fillDefaultAssignments } from "@/components/seating/seating-wizard-state";
import { useSeating, useUpdateSeatingDraft } from "@/components/seating/use-seating";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { CloseIcon } from "@/icons/list-icons";
import { getGuestList, type Guest } from "@/lib/guests-api";
import { haptics } from "@/lib/haptics";
import type { SeatingDraftPayload } from "@/lib/seating-api";
import type { SeatingGuestAssign, SeatingGuestGroup } from "@/lib/seating-draft";
import { flattenSeatingGuests } from "@/lib/seating-guests";
import { toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HIT_SLOP = 12;

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/seating");
}

export function SeatingGroupsScreen() {
  const guests = useQuery({ queryKey: guestsQueryKey, queryFn: getGuestList });
  const seating = useSeating();
  const draft = seating.data?.draft ?? null;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-seating-groups">
      {guests.data && draft ? (
        <GroupsForm guests={guests.data.guests} draft={draft} />
      ) : (
        <PageLoader label="Завантажуємо гостей…" />
      )}
    </SafeAreaView>
  );
}

function GroupsForm({ guests, draft }: { guests: Guest[]; draft: SeatingDraftPayload }) {
  const insets = useSafeAreaInsets();
  const { ownerName, partnerName } = useCoupleNames();
  const save = useUpdateSeatingDraft();
  const { hasPresidium, hasKidsTable } = draft.tables;

  const [groups, setGroups] = useState<SeatingGuestGroup[]>(draft.guests.groups);
  const [storedAssignments, setAssignments] = useState<Record<string, SeatingGuestAssign>>(draft.guests.assignments);
  const [detachedKeys, setDetachedKeys] = useState(() => new Set(draft.guests.detachedKeys ?? []));

  const flatGuests = useMemo(() => flattenSeatingGuests(guests), [guests]);
  const assignments = useMemo(
    () => fillDefaultAssignments(storedAssignments, flatGuests, hasKidsTable),
    [storedAssignments, flatGuests, hasKidsTable],
  );

  async function submit() {
    haptics.success();
    const next = { ...draft, guests: { groups, assignments, detachedKeys: Array.from(detachedKeys) } };
    // mutateAsync, а не колбеки mutate: ті губляться, якщо форма перемонтувалась під час запиту.
    try {
      await save.mutateAsync(next);
    } catch {
      return; // помилку показує тост хука
    }
    toast.success("Групи оновлено");
    leave();
  }

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text variant="heading" accessibilityRole="header" style={styles.flex}>
          Редагувати групи
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={leave}>
          <CloseIcon />
        </Pressable>
      </View>
      <KeyboardAwareScrollView
        testID="seat-groups-scroll"
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <GroupsEditor
          flatGuests={flatGuests}
          groups={groups}
          onGroupsChange={setGroups}
          assignments={assignments}
          onAssignmentsChange={setAssignments}
          detachedKeys={detachedKeys}
          onDetach={(key) => setDetachedKeys((prev) => new Set(prev).add(key))}
          hasPresidium={hasPresidium}
          hasKidsTable={hasKidsTable}
          ownerName={ownerName}
          partnerName={partnerName}
          groupsLead="Створіть групи гостей, щоб було зручніше розсаджувати гостей та орієнтуватися в розсадці. Автоматична розсадка посадить усіх по групах."
        />
      </KeyboardAwareScrollView>
      <View style={[styles.footer, { paddingBottom: spacing.xxl + insets.bottom }]}>
        <View style={styles.flex}>
          <Button tone="ghost" size="m" fullWidth testID="seat-groups-cancel" onPress={leave}>
            Скасувати
          </Button>
        </View>
        <View style={styles.flex}>
          <Button tone="ink" size="m" fullWidth loading={save.isPending} testID="seat-groups-save" onPress={submit}>
            Додати
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  body: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x3,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.ml,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    backgroundColor: cabinet.surface,
  },
});
