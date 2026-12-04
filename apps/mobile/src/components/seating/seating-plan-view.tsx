// План розсадки (seating-plan.tsx вебу, ≤767px): шапка «Розсадка» / «План розсадки»,
// «Не збережено» при помилці авто-збереження, три таби — карта, список гостей, столи.
// На карті гостей і столи перетягують, тап по порожньому місцю — «Посадити».
// PDF і «Дизайн» (шапка вебу) — крок 2.15e.
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { BackTitle } from "@/components/cabinet/page-header";
import { haptics } from "@/lib/haptics";
import type { Guest } from "@/lib/guests-api";
import type { SeatingDraftPayload, SeatingPlanPayload } from "@/lib/seating-api";
import {
  HIDDEN_GROUP_COLOR,
  KIDS_COLOR,
  NO_PLAN_FILTERS,
  colorForAssign,
  filterPlanGuests,
  guestSeats,
  moveTable,
  planFilterCounts,
  type PlanFilters,
  type PlanFlatGuest,
  type SeatAt,
} from "@/lib/seating-plan";
import { brand, cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";

import { PlanGuestsTab } from "./plan-guests-tab";
import { PlanMapTab, type GroupChip } from "./plan-map-tab";
import { PlanTablesTab } from "./plan-tables-tab";
import { SeatConflictSheet } from "./seat-conflict-sheet";
import { SeatPickSheet } from "./seat-pick-sheet";
import type { GuestDropTarget } from "./seating-plan-canvas";
import { PLAN_TABS, activeFilterChips, sideLabels, type PlanTab } from "./seating-plan-view-state";
import { useSeatPlacement } from "./use-seat-placement";
import { useSeatingPlan } from "./use-seating-plan";

const TAB_LINE = 2;
const AUTOSAVE_DOT = 6;

type Props = {
  guests: Guest[];
  draft: SeatingDraftPayload;
  initialPlan: SeatingPlanPayload | null;
  ownerName: string;
  partnerName: string;
  refreshing: boolean;
  onRefresh: () => void;
};

export function SeatingPlanView({ guests, draft, initialPlan, ownerName, partnerName, refreshing, onRefresh }: Props) {
  const { flat, tables, setTables, chairHost, detachedKeys, saveFailed } = useSeatingPlan({
    guests,
    draft,
    initialPlan,
    partnerOneName: ownerName,
    partnerTwoName: partnerName,
  });
  const [tab, setTab] = useState<PlanTab>("guests");
  const [showNames, setShowNames] = useState(true);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<PlanFilters>(NO_PLAN_FILTERS);
  /** Групи, чий колір вимкнено на карті (presidium / kids / id групи). */
  const [hiddenGroups, setHiddenGroups] = useState<Set<string>>(() => new Set());
  /** Порожнє місце, на яке садимо через «Посадити». */
  const [seatPick, setSeatPick] = useState<SeatAt | null>(null);

  const { assignments, groups } = draft.guests;
  const namedGroups = useMemo(() => groups.filter((g) => g.name.trim()), [groups]);
  const guestMap = useMemo(() => new Map(flat.map((g) => [g.key, g])), [flat]);
  const seatOf = useMemo(() => guestSeats(tables, chairHost), [tables, chairHost]);
  const seatedKeys = useMemo(() => new Set(seatOf.keys()), [seatOf]);
  const placement = useSeatPlacement({ flat, guestMap, tables, setTables, seatOf, detachedKeys, chairHost });
  const chairKidsOf = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const [kid, host] of chairHost) m.set(host, [...(m.get(host) ?? []), kid]);
    return m;
  }, [chairHost]);

  const colorOf = useCallback(
    (guestKey: string) => {
      const assign = assignments[guestKey] ?? null;
      return typeof assign === "string" && hiddenGroups.has(assign) ? HIDDEN_GROUP_COLOR : colorForAssign(assign, groups);
    },
    [assignments, groups, hiddenGroups],
  );
  const groupColor = useCallback((id: string) => colorForAssign(id, groups), [groups]);
  const clusterRootOf = useCallback(
    (g: PlanFlatGuest) => (detachedKeys.has(g.key) ? null : g.clusterKey),
    [detachedKeys],
  );

  const sides = useMemo(() => sideLabels(ownerName, partnerName), [ownerName, partnerName]);
  const shownGuests = useMemo(
    () => filterPlanGuests(flat, query, filters, seatOf, assignments, detachedKeys),
    [flat, query, filters, seatOf, assignments, detachedKeys],
  );
  const counts = useMemo(
    () => planFilterCounts(flat, seatOf, assignments, namedGroups, tables, draft.tables),
    [flat, seatOf, assignments, namedGroups, tables, draft.tables],
  );
  const chips = useMemo(
    () => activeFilterChips(filters, namedGroups, tables, sides),
    [filters, namedGroups, tables, sides],
  );
  const groupChips = useMemo<GroupChip[]>(
    () => [
      ...(draft.tables.hasPresidium ? [{ id: "presidium", label: "Президіум", color: colorForAssign("presidium", groups) }] : []),
      ...namedGroups.map((g) => ({ id: g.id, label: g.name, color: colorForAssign(g.id, groups) })),
      ...(draft.tables.hasKidsTable ? [{ id: "kids", label: "Діти", color: KIDS_COLOR }] : []),
    ],
    [draft.tables.hasPresidium, draft.tables.hasKidsTable, namedGroups, groups],
  );

  const onSeatPress = useCallback((tableId: string, seatId: string, guestKey: string | null) => {
    // Шторка гостя на місці — крок 2.15d.
    if (!guestKey) setSeatPick({ tableId, seatId });
  }, []);
  const { placeAt, placeAtTable } = placement;
  const onGuestDrop = useCallback(
    (guestKey: string, target: GuestDropTarget) => {
      if (target.kind === "seat") placeAt(target.tableId, target.seatId, guestKey);
      else placeAtTable(target.tableId, guestKey);
    },
    [placeAt, placeAtTable],
  );
  const onTableMove = useCallback(
    (tableId: string, x: number, y: number) => setTables((cur) => moveTable(cur, tableId, x, y)),
    [setTables],
  );

  function toggleGroup(id: string) {
    setHiddenGroups((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  let content;
  if (tab === "map") {
    content = (
      <PlanMapTab
        tables={tables}
        guestMap={guestMap}
        colorOf={colorOf}
        chairKidsOf={chairKidsOf}
        showNames={showNames}
        onShowNamesChange={setShowNames}
        groupChips={groupChips}
        hiddenGroups={hiddenGroups}
        onToggleGroup={toggleGroup}
        onSeatPress={onSeatPress}
        onGuestDrop={onGuestDrop}
        onTableMove={onTableMove}
      />
    );
  } else if (tab === "tables") {
    content = <PlanTablesTab tables={tables} refreshing={refreshing} onRefresh={onRefresh} />;
  } else {
    content = (
      <PlanGuestsTab
        guests={shownGuests}
        seatedKeys={seatedKeys}
        colorOf={colorOf}
        clusterRootOf={clusterRootOf}
        query={query}
        onQueryChange={setQuery}
        filters={filters}
        onFiltersChange={setFilters}
        chips={chips}
        groupColor={groupColor}
        counts={counts}
        namedGroups={namedGroups}
        tablesDraft={draft.tables}
        tables={tables}
        sides={sides}
        ownerName={ownerName}
        partnerName={partnerName}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <View style={styles.root} testID="seat-plan">
      <View style={styles.header}>
        <BackTitle
          title={tab === "map" ? "План розсадки" : "Розсадка"}
          end={saveFailed ? <SaveFailed /> : null}
        />
      </View>
      <View style={styles.tabs} accessibilityRole="tablist">
        {PLAN_TABS.map(({ id, label }) => {
          const active = id === tab;
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              testID={`seat-plan-tab-${id}`}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => {
                if (!active) haptics.selection();
                setTab(id);
              }}
            >
              <Text
                variant={active ? "seatPlanTabActive" : "seatPlanTab"}
                color={active ? brand.ink : cabinet.seatMuted}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {content}
      <SeatPickSheet
        seat={seatPick}
        flat={flat}
        seatOf={seatOf}
        chairHost={chairHost}
        assignments={assignments}
        detachedKeys={detachedKeys}
        clusterRootOf={clusterRootOf}
        filters={filters}
        onFiltersChange={setFilters}
        counts={counts}
        namedGroups={namedGroups}
        tablesDraft={draft.tables}
        tables={tables}
        sides={sides}
        ownerName={ownerName}
        partnerName={partnerName}
        onPick={(seat, guestKey) => {
          // Як у вебі: посадили — «Посадити» закривається; конфлікт відкривається поверх.
          if (placement.placeAt(seat.tableId, seat.seatId, guestKey)) setSeatPick(null);
        }}
        onClose={() => setSeatPick(null)}
      />
      <SeatConflictSheet
        conflict={placement.conflict}
        tables={tables}
        guestMap={guestMap}
        matesOf={placement.matesOf}
        guestName={placement.guestName}
        onClose={placement.closeConflict}
        onPlaceWithout={(conflict) => {
          placement.placeWithoutMates(conflict);
          setSeatPick(null);
        }}
        onPlaceFreeing={(conflict, unit) => {
          placement.placeFreeing(conflict, unit);
          setSeatPick(null);
        }}
      />
    </View>
  );
}

function SaveFailed() {
  return (
    <View style={styles.autosave} accessibilityRole="alert" testID="seat-plan-save-failed">
      <View style={styles.autosaveDot} />
      <Text variant="seatPlanAutosave" color={cabinet.seatPlanError}>
        Не збережено
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  tabs: {
    flexDirection: "row",
    marginTop: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanTabLine,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingTop: spacing.lg,
    paddingBottom: spacing.lx,
    paddingHorizontal: spacing.xs,
    marginBottom: -1,
    borderBottomWidth: TAB_LINE,
    borderBottomColor: "transparent",
  },
  tabActive: {
    borderBottomColor: brand.ink,
  },
  autosave: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  autosaveDot: {
    width: AUTOSAVE_DOT,
    height: AUTOSAVE_DOT,
    borderRadius: AUTOSAVE_DOT / 2,
    backgroundColor: cabinet.seatPlanErrorDot,
  },
});
