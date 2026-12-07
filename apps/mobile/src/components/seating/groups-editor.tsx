// Групи й гості — спільне для кроку 2 візарда (seating-wizard.tsx) і «Редагувати групи»
// (seating-groups-modal.tsx): поля груп, «Додати групу», список гостей з плашкою групи
// (ланцюжок отримує групу разом), меню ⋮ з «Від’єднати». Стан тримає батько.
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useProgressiveCount } from "@/hooks/use-progressive-count";
import type { SeatingGuestAssign, SeatingGuestGroup } from "@/lib/seating-draft";
import { applyLinkedAssign, clusterFlags, orderDetachedLast, type SeatingFlatGuest } from "@/lib/seating-guests";
import { cabinet, spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { Text } from "@/ui/text";

import { GuestMenuSheet } from "./guest-menu-sheet";
import { assignBadge, assignOptions, clearGroupAssignments, groupId, showAssign } from "./seating-wizard-state";
import { AddGroupButton, GroupRow, WizardCard, WizardGuestRow } from "./wizard-parts";

type Assignments = Record<string, SeatingGuestAssign>;

type Props = {
  flatGuests: SeatingFlatGuest[];
  groups: SeatingGuestGroup[];
  onGroupsChange: (update: (groups: SeatingGuestGroup[]) => SeatingGuestGroup[]) => void;
  /** Призначення з уже заповненими початковими (fillDefaultAssignments). */
  assignments: Assignments;
  onAssignmentsChange: (assignments: Assignments) => void;
  detachedKeys: Set<string>;
  onDetach: (key: string) => void;
  hasPresidium: boolean;
  hasKidsTable: boolean;
  ownerName: string;
  partnerName: string;
  /** Підводка до груп: у візарді й у «Редагувати групи» вона різна. */
  groupsLead: string;
};

export function GroupsEditor({
  flatGuests,
  groups,
  onGroupsChange,
  assignments,
  onAssignmentsChange,
  detachedKeys,
  onDetach,
  hasPresidium,
  hasKidsTable,
  ownerName,
  partnerName,
  groupsLead,
}: Props) {
  const [assignRow, setAssignRow] = useState<SeatingFlatGuest | null>(null);
  const [menuRow, setMenuRow] = useState<SeatingFlatGuest | null>(null);

  const namedGroups = useMemo(() => groups.filter((group) => group.name.trim()), [groups]);
  const shownGuests = useMemo(() => orderDetachedLast(flatGuests, detachedKeys), [flatGuests, detachedKeys]);
  // Сотні рядків одним кадром заморожують перехід на крок — монтуємо порціями.
  const mountedCount = useProgressiveCount(shownGuests.length);

  function removeGroup(id: string) {
    onGroupsChange((prev) => prev.filter((group) => group.id !== id));
    onAssignmentsChange(clearGroupAssignments(assignments, id));
  }

  const openAssign = useCallback((row: SeatingFlatGuest) => setAssignRow(row), []);
  const openMenu = useCallback((row: SeatingFlatGuest) => setMenuRow(row), []);

  const menuLinkedName =
    menuRow?.linkedTo && !detachedKeys.has(menuRow.key) ? (flatGuests.find((g) => g.key === menuRow.linkedTo)?.name ?? null) : null;

  return (
    <>
      <WizardCard title="Створіть групи гостей" lead={groupsLead}>
        {groups.length > 0 ? (
          <View style={styles.groups}>
            {groups.map((group, index) => (
              <GroupRow
                key={group.id}
                index={index}
                name={group.name}
                onChange={(name) => onGroupsChange((prev) => prev.map((g) => (g.id === group.id ? { ...g, name } : g)))}
                onRemove={() => removeGroup(group.id)}
              />
            ))}
          </View>
        ) : null}
        <AddGroupButton onPress={() => onGroupsChange((prev) => [...prev, { id: groupId(), name: "" }])} />
      </WizardCard>

      <WizardCard
        title="Гості"
        lead="Додайте гостей в групи. Перегляньте гостей, якщо деякі з них пов’язані, вони будуть посаджені завжди разом. Ви можете їх роз’єднати, натиснувши на 3 крапки і вибравши опцію “Від’єднати”."
      >
        {flatGuests.length === 0 ? (
          <Text variant="seatLead" color={cabinet.seatMuted}>
            Список гостей порожній.
          </Text>
        ) : (
          <View style={styles.guests}>
            {shownGuests.slice(0, mountedCount).map((row, index) => {
              const linked = Boolean(row.linkedTo) && !detachedKeys.has(row.key);
              const cluster = clusterFlags(shownGuests, index, (r) => (detachedKeys.has(r.key) ? null : (r.linkedTo ?? r.key)));
              const value = assignments[row.key] ?? null;
              return (
                <WizardGuestRow
                  key={row.key}
                  row={row}
                  cluster={cluster}
                  badge={showAssign(row, linked, assignments) ? assignBadge(value, namedGroups) : null}
                  ownerName={ownerName}
                  partnerName={partnerName}
                  onAssign={openAssign}
                  onMenu={openMenu}
                />
              );
            })}
          </View>
        )}
      </WizardCard>

      <ActionSheet
        open={assignRow !== null}
        onClose={() => setAssignRow(null)}
        title={assignRow?.name}
        testID="seat-assign"
        items={
          assignRow
            ? assignOptions(namedGroups, hasPresidium, hasKidsTable).map((option) => ({
                key: option.value ?? "none",
                label: option.label,
                active: (assignments[assignRow.key] ?? null) === option.value,
                onPress: () => onAssignmentsChange(applyLinkedAssign(assignments, flatGuests, detachedKeys, assignRow.key, option.value)),
              }))
            : []
        }
      />

      <GuestMenuSheet
        guest={menuRow ? { name: menuRow.name, status: menuRow.rsvpStatus, linkedName: menuLinkedName } : null}
        onClose={() => setMenuRow(null)}
        onDetach={() => {
          if (menuRow) onDetach(menuRow.key);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  groups: {
    gap: spacing.xxl,
  },
  guests: {
    gap: spacing.xs,
  },
});
