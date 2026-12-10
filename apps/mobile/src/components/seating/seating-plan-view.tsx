// План розсадки (seating-plan.tsx вебу, ≤767px): шапка «Розсадка» на всіх табах,
// «Не збережено» при помилці авто-збереження, три таби — карта, список гостей, столи.
// На карті гостей і столи перетягують, тап по порожньому місцю — «Посадити», по гостеві —
// шторка гостя, по столу — картка столу. «Додати стіл», «Редагувати групи», повний стіл.
// У шапці на всіх табах — «Друк ▾» (шторка): «План у PDF» (план з іменами), «Іменні картки»
// (екран seating-name-cards), «Посадкова карта» — скоро.
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { BackTitle } from "@/components/cabinet/page-header";
import { haptics } from "@/lib/haptics";
import type { Guest } from "@/lib/guests-api";
import type { SeatingDraftPayload, SeatingPlanPayload } from "@/lib/seating-api";
import type { SeatTableKind } from "@/lib/seat-layout";
import {
  COUPLE_GUEST_ID,
  HIDDEN_GROUP_COLOR,
  KIDS_COLOR,
  NO_PLAN_FILTERS,
  TABLE_KIND_OPTIONS,
  addPlanTables,
  colorForAssign,
  detachTarget,
  filterPlanGuests,
  freeGuestAtTable,
  freeGuestCluster,
  guestPopoverInfo,
  guestSeats,
  planFilterCounts,
  swapSeatGuests,
  tableNumber,
  type PlanFilters,
  type PlanFlatGuest,
  type PlanTable,
  type SeatAt,
} from "@/lib/seating-plan";
import { applyTableDraft } from "@/lib/seating-table-edit";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { ActionSheet } from "@/ui/action-sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { AddTableSheet } from "./add-table-sheet";
import { FullTableSheet, type FullTableView } from "./full-table-sheet";
import { GuestActionsSheet, type GuestSheetKind } from "./guest-actions-sheet";
import { PlanGuestsTab } from "./plan-guests-tab";
import { NO_GROUP_CHIP, PlanMapTab, type GroupChip } from "./plan-map-tab";
import { PlanPrintButton } from "./plan-print-buttons";
import { PlanTablesTab } from "./plan-tables-tab";
import { SeatConflictSheet } from "./seat-conflict-sheet";
import { SeatPickSheet } from "./seat-pick-sheet";
import { keepPlanInBounds, moveTableFree } from "./plan-canvas-geometry";
import { usePlanFonts, type GuestDropTarget, type PlanFocus } from "./seating-plan-canvas";
import { sharePlanPdf } from "./seating-print";
import { PLAN_TABS, activeFilterChips, sideLabels, type PlanTab } from "./seating-plan-view-state";
import { TableSheet } from "./table-sheet";
import { useSeatPlacement } from "./use-seat-placement";
import { useSetGuestRsvp, useUpdateSeatingDraft } from "./use-seating";
import { useSeatingPlan } from "./use-seating-plan";
import { undoToast } from "./undo-toast";

const TAB_HEIGHT = 34;
const TAB_INSET = 3;
const TAB_SHADOW_RADIUS = 4;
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
  const [tab, setTab] = useState<PlanTab>("map");
  const [showNames, setShowNames] = useState(true);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<PlanFilters>(NO_PLAN_FILTERS);
  /** Групи, чий колір вимкнено на карті (presidium / kids / id групи). */
  const [hiddenGroups, setHiddenGroups] = useState<Set<string>>(() => new Set());
  /** Порожнє місце, на яке садимо через «Посадити». */
  const [seatPick, setSeatPick] = useState<SeatAt | null>(null);
  /** Картка столу. */
  const [tableSheetId, setTableSheetId] = useState<string | null>(null);
  /** «Додати стіл»: меню видів і форма для обраного виду. */
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [printMenuOpen, setPrintMenuOpen] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const planFonts = usePlanFonts();
  const [addKind, setAddKind] = useState<SeatTableKind | null>(null);
  /** Шторка гостя: з місця на карті або зі списку. */
  const [guestSheet, setGuestSheet] = useState<{ kind: GuestSheetKind; key: string } | null>(null);
  /** «Посадити / Пересадити за стіл…» — гість, для якого обираємо стіл. */
  const [tablePickKey, setTablePickKey] = useState<string | null>(null);
  /** «Показати на карті». */
  const [focus, setFocus] = useState<PlanFocus | null>(null);
  // Останній план — для «Скасувати» після перетягування стола (знімок на початку жесту).
  const latestTables = useRef(tables);
  useEffect(() => {
    latestTables.current = tables;
  });
  const tableDragBefore = useRef<PlanTable[] | null>(null);
  // Стіл, що стоїть на самому краю плану (збережений раніше), — крісла не обрізаються.
  useEffect(() => {
    if (!tableDragBefore.current) setTables(keepPlanInBounds);
  }, [tables, setTables]);
  const updateDraft = useUpdateSeatingDraft();
  const setRsvp = useSetGuestRsvp();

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
      return hiddenGroups.has(assign ?? NO_GROUP_CHIP) ? HIDDEN_GROUP_COLOR : colorForAssign(assign, groups);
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
      // «Без групи» — окремим чипом, щойно є хоч один такий гість (або всі без групи).
      ...(flat.some((g) => (assignments[g.key] ?? null) === null)
        ? [{ id: NO_GROUP_CHIP, label: "Без групи", color: colorForAssign(null, groups) }]
        : []),
    ],
    [draft.tables.hasPresidium, draft.tables.hasKidsTable, namedGroups, groups, flat, assignments],
  );

  const onSeatPress = useCallback((tableId: string, seatId: string, guestKey: string | null) => {
    if (guestKey) setGuestSheet({ kind: "seat", key: guestKey });
    else setSeatPick({ tableId, seatId });
  }, []);
  const openGuest = useCallback((key: string) => setGuestSheet({ kind: "list", key }), []);
  const { placeAt, placeAtTable } = placement;
  const onGuestDrop = useCallback(
    (guestKey: string, target: GuestDropTarget) => {
      if (target.kind === "seat") placeAt(target.tableId, target.seatId, guestKey, true);
      else placeAtTable(target.tableId, guestKey, true);
    },
    [placeAt, placeAtTable],
  );
  const onTableMove = useCallback(
    (tableId: string, x: number, y: number) => setTables((cur) => moveTableFree(cur, tableId, x, y)),
    [setTables],
  );

  const onTableDragStart = useCallback(() => {
    tableDragBefore.current = latestTables.current;
  }, []);
  const onTableDragEnd = useCallback(
    (tableId: string) => {
      const before = tableDragBefore.current;
      tableDragBefore.current = null;
      // Стіл могли відтягти за лівий / верхній край — зсуваємо план, щоб нічого не обрізалось.
      setTables(keepPlanInBounds);
      const was = before?.find((t) => t.id === tableId);
      const now = latestTables.current.find((t) => t.id === tableId);
      if (!before || !was || !now || (was.x === now.x && was.y === now.y)) return;
      undoToast(`${now.label} переміщено`, () => setTables(() => before));
    },
    [setTables],
  );

  /** Зміна плану з тостом «… · Скасувати», що повертає план, яким він був. */
  function changeWithUndo(message: string, update: (cur: PlanTable[]) => PlanTable[]) {
    const before = tables;
    setTables(update);
    undoToast(message, () => setTables(() => before));
  }

  const editingTable = tableSheetId ? (tables.find((t) => t.id === tableSheetId) ?? null) : null;
  const previewGuest = useCallback(
    (key: string) => {
      const g = guestMap.get(key);
      return g ? { name: g.name, color: colorForAssign(assignments[key] ?? null, groups) } : null;
    },
    [guestMap, assignments, groups],
  );
  // Шторки порівнюють об’єкти (показ під час закриття), тож тримаємо їх стабільними.
  const guestInfo = useMemo(
    () =>
      guestSheet
        ? guestPopoverInfo(guestSheet.key, { guestMap, tables, seatOf, detachedKeys, chairHost, guests: draft.guests })
        : null,
    [guestSheet, guestMap, tables, seatOf, detachedKeys, chairHost, draft.guests],
  );
  const fullTarget = placement.fullTable;
  const fullTableView = useMemo(() => fullTableOf(fullTarget, tables, guestMap), [fullTarget, tables, guestMap]);

  function closeGuestSheet() {
    setGuestSheet(null);
  }

  function freeGuest(key: string) {
    changeWithUndo(`${guestMap.get(key)?.name ?? "Гість"} тепер без місця`, (cur) =>
      freeGuestAtTable(cur, key, flat, detachedKeys),
    );
    closeGuestSheet();
  }

  function showOnMap(key: string) {
    const seat = seatOf.get(key);
    closeGuestSheet();
    if (!seat) return;
    setTab("map");
    setFocus({ tableId: seat.tableId, seatId: seat.seatId, nonce: Date.now() });
  }

  /** «Від’єднати від …»: супутник стає окремим гостем і встає з місця разом із ланцюжком. */
  function detachLinked(key: string) {
    const guest = guestMap.get(key);
    const target = guest ? detachTarget(guest) : null;
    if (!target) return;
    setTables((cur) => freeGuestCluster(cur, target, flat, detachedKeys));
    updateDraft.mutate({
      ...draft,
      guests: { ...draft.guests, detachedKeys: [...detachedKeys, target] },
    });
    haptics.success();
    closeGuestSheet();
  }

  function toggleGroup(id: string) {
    setHiddenGroups((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // «Зберегти PDF» (printCanvas вебу): план з іменами, обрізаний по столах.
  async function savePdf() {
    if (tables.length === 0) {
      toast.info("Спочатку додай столи на план");
      return;
    }
    if (!planFonts || savingPdf) return;
    haptics.selection();
    setSavingPdf(true);
    try {
      await sharePlanPdf({ tables, guestMap, colorOf, chairKidsOf }, planFonts);
    } catch (error) {
      haptics.error();
      toast.error(error instanceof Error ? error.message : "Не вдалося зберегти PDF");
    } finally {
      setSavingPdf(false);
    }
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
        onTablePress={setTableSheetId}
        onGuestDrop={onGuestDrop}
        onTableMove={onTableMove}
        onAddTable={() => setAddMenuOpen(true)}
        onEditGroups={() => router.push("/seating-groups")}
        onTableDragStart={onTableDragStart}
        onTableDragEnd={onTableDragEnd}
        focus={focus}
        search={{ guests: flat, seatOf, tables, onPick: showOnMap }}
        progress={{ seated: counts.seat.seated, total: counts.seat.all }}
        onShowUnseated={() => {
          setFilters({ ...NO_PLAN_FILTERS, seat: "unseated" });
          setQuery("");
          setTab("guests");
        }}
      />
    );
  } else if (tab === "tables") {
    content = (
      <PlanTablesTab
        tables={tables}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onAddTable={() => setAddMenuOpen(true)}
        onTablePress={setTableSheetId}
      />
    );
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
        onGuestPress={openGuest}
      />
    );
  }

  return (
    <View style={styles.root} testID="seat-plan">
      <View style={styles.header}>
        <BackTitle
          title="Розсадка"
          end={
            <View style={styles.headerEnd}>
              {saveFailed ? <SaveFailed /> : null}
              <PlanPrintButton saving={savingPdf} onPress={() => setPrintMenuOpen(true)} />
            </View>
          }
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
        onGuestMenu={(key) => {
          setSeatPick(null);
          openGuest(key);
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
      <FullTableSheet view={fullTableView} onClose={placement.closeFullTable} onReplace={placement.replaceAtFullTable} />
      <TableSheet
        table={editingTable}
        guestOf={previewGuest}
        onClose={() => setTableSheetId(null)}
        onChange={(next, undo) => {
          if (undo) changeWithUndo(undo, (cur) => applyTableDraft(cur, next));
          else setTables((cur) => applyTableDraft(cur, next));
        }}
        onDelete={(table) => {
          setTableSheetId(null);
          changeWithUndo(`${table.label} видалено`, (cur) => cur.filter((t) => t.id !== table.id));
        }}
        onSeatPress={(tableId, seatId) => {
          // Зайняте крісло — відкриваємо гостя, як на карті; порожнє — «Посадити».
          const seated = tables.find((t) => t.id === tableId)?.seats.find((seat) => seat.id === seatId)?.guestKey ?? null;
          if (seated) setGuestSheet({ kind: "seat", key: seated });
          else setSeatPick({ tableId, seatId });
        }}
      />
      <ActionSheet
        open={tablePickKey !== null}
        onClose={() => setTablePickKey(null)}
        title={tablePickKey && seatOf.has(tablePickKey) ? "Пересадити за стіл" : "Посадити за стіл"}
        testID="seat-table-pick"
        items={tables.map((t) => {
          const free = t.seats.filter((seat) => !seat.guestKey).length;
          const here = tablePickKey !== null && seatOf.get(tablePickKey)?.tableId === t.id;
          return {
            key: t.id,
            label: t.label,
            badge: here ? "тут сидить" : free > 0 ? `вільно ${free}` : "повний",
            active: here,
            disabled: here,
            onPress: () => {
              const key = tablePickKey;
              setTablePickKey(null);
              if (key) placement.placeAtTable(t.id, key, true);
            },
          };
        })}
      />
      <ActionSheet
        open={addMenuOpen}
        onClose={() => setAddMenuOpen(false)}
        title="Додати стіл"
        testID="seat-add-kind"
        items={TABLE_KIND_OPTIONS.map(([kind, label]) => ({ key: kind, label, onPress: () => setAddKind(kind) }))}
      />
      <ActionSheet
        open={printMenuOpen}
        onClose={() => setPrintMenuOpen(false)}
        title="Друк"
        testID="seat-print"
        items={[
          { key: "pdf", label: "План у PDF", onPress: () => void savePdf() },
          { key: "name-cards", label: "Іменні картки", onPress: () => router.push("/seating-name-cards") },
          { key: "chart", label: "Посадкова карта", badge: "Скоро буде!", disabled: true, onPress: () => undefined },
        ]}
      />
      <AddTableSheet
        kind={addKind}
        onClose={() => setAddKind(null)}
        onAdd={(kind, count, seats) => {
          const next = addPlanTables(tables, kind, count, seats);
          setTables(() => next);
          setAddKind(null);
          // Показуємо, де з’явився новий стіл.
          const added = next[tables.length];
          const seat = added?.seats[0];
          if (added && seat && tab === "map") setFocus({ tableId: added.id, seatId: seat.id, nonce: Date.now() });
        }}
      />
      <GuestActionsSheet
        kind={guestSheet?.kind ?? "list"}
        info={guestInfo}
        onClose={closeGuestSheet}
        onFree={() => guestInfo && freeGuest(guestInfo.key)}
        onSwap={(otherKey) => {
          if (guestInfo) {
            const names = `${guestInfo.name} і ${guestMap.get(otherKey)?.name ?? "гість"}`;
            changeWithUndo(`${names} помінялися місцями`, (cur) => swapSeatGuests(cur, guestInfo.key, otherKey));
          }
          closeGuestSheet();
        }}
        onSetRsvp={(status) => {
          if (!guestInfo || guestInfo.guestId === COUPLE_GUEST_ID) return;
          setRsvp.mutate({ guestId: guestInfo.guestId, status }, { onSuccess: closeGuestSheet });
        }}
        onDetach={() => guestInfo && detachLinked(guestInfo.key)}
        onPickTable={() => {
          if (!guestInfo) return;
          if (tables.length === 0) {
            toast.info("Спочатку додай столи на план");
            return;
          }
          const key = guestInfo.key;
          closeGuestSheet();
          setTablePickKey(key);
        }}
        onShowOnMap={() => guestInfo && showOnMap(guestInfo.key)}
      />
    </View>
  );
}

/** Тексти «За столом N більше немає місця»: номер стола, гість і хто вже сидить. */
function fullTableOf(
  target: { tableId: string; guestKey: string } | null,
  tables: PlanTable[],
  guestMap: Map<string, PlanFlatGuest>,
): FullTableView | null {
  const table = target ? tables.find((t) => t.id === target.tableId) : null;
  const guest = target ? guestMap.get(target.guestKey) : null;
  if (!table || !guest) return null;
  return {
    tableNo: tableNumber(table),
    guestName: guest.name,
    occupants: table.seats.flatMap((s) =>
      s.guestKey ? [{ key: s.guestKey, name: guestMap.get(s.guestKey)?.name ?? "Гість" }] : [],
    ),
  };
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
  headerEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  root: {
    flex: 1,
  },
  // Шапка щільніша, ніж на інших екранах: місце віддаємо карті.
  header: {
    paddingHorizontal: spacing.xl,
  },
  // Сегментований перемикач: три однакові сегменти, активний — білий «острівець».
  tabs: {
    flexDirection: "row",
    marginTop: spacing.sm,
    marginHorizontal: spacing.xl,
    padding: TAB_INSET,
    borderRadius: radii.pill,
    backgroundColor: cabinet.seatPlanTabTrack,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: TAB_HEIGHT,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.pill,
  },
  tabActive: {
    backgroundColor: cabinet.surface,
    shadowColor: cabinet.seatPlanPanelShadow,
    shadowOpacity: 1,
    shadowRadius: TAB_SHADOW_RADIUS,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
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
