// «Посадити» (.seat-pick-modal вебу, на мобілці — на весь екран): тап по порожньому місцю →
// список гостей без місця з власним пошуком; з фільтрів списку діють лише група й сторона
// (їх і показує шторка «Фільтри»). Тап по гостеві садить його на це місце;
// ⋮ — закриває «Посадити» і відкриває шторку дій з гостем (як у вебі).
// Без пошуку зверху — «Підходять за цей стіл»: гості з груп тих, хто вже сидить за столом.
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { FiltersSheet } from "@/components/cabinet/list-controls";
import { SheetHead } from "@/components/vendors/sheet-parts";
import type { SeatingGuestGroup, SeatingGuestsDraft, SeatingTablesDraft } from "@/lib/seating-draft";
import { clusterFlags } from "@/lib/seating-guests";
import {
  pickableGuests,
  type PlanFilterCounts,
  type PlanFilters,
  type PlanFlatGuest,
  type PlanTable,
  type SeatAt,
} from "@/lib/seating-plan";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";

import { FilterSheetGroups, PlanGuestRow, Toolbar } from "./plan-guests-tab";
import { splitSuggested } from "./seat-pick-suggest";

const PICK_SECTIONS = ["group", "side"] as const;

type PickRow =
  | { kind: "guest"; guest: PlanFlatGuest; cluster: ReturnType<typeof clusterFlags> }
  | { kind: "head"; key: string; label: string };

type Props = {
  /** Місце, на яке садимо; null — шторка закрита. */
  seat: SeatAt | null;
  flat: PlanFlatGuest[];
  seatOf: Map<string, SeatAt>;
  chairHost: Map<string, string>;
  assignments: SeatingGuestsDraft["assignments"];
  detachedKeys: Set<string>;
  clusterRootOf: (guest: PlanFlatGuest) => string | null;
  filters: PlanFilters;
  onFiltersChange: (filters: PlanFilters) => void;
  counts: PlanFilterCounts;
  namedGroups: SeatingGuestGroup[];
  tablesDraft: SeatingTablesDraft;
  tables: PlanTable[];
  sides: { bride: string; groom: string };
  ownerName: string;
  partnerName: string;
  onPick: (seat: SeatAt, guestKey: string) => void;
  onGuestMenu: (guestKey: string) => void;
  onClose: () => void;
};

export function SeatPickSheet(props: Props) {
  const { seat, onClose } = props;
  return (
    <Sheet
      open={Boolean(seat)}
      onClose={onClose}
      fullHeight
      testID="seat-pick-sheet"
      header={<SheetHead title="Посадити" onClose={onClose} />}
    >
      {/* key: кожне відкриття — з чистим пошуком */}
      {seat ? <PickBody key={`${seat.tableId}:${seat.seatId}`} {...props} seat={seat} /> : null}
    </Sheet>
  );
}

function PickBody(props: Props & { seat: SeatAt }) {
  const { seat, filters, ownerName, partnerName, clusterRootOf, onPick, onGuestMenu } = props;
  const [query, setQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState(filters);

  const guests = useMemo(
    () =>
      pickableGuests(props.flat, query, filters, props.seatOf, props.chairHost, props.assignments, props.detachedKeys),
    [props.flat, query, filters, props.seatOf, props.chairHost, props.assignments, props.detachedKeys],
  );
  const table = props.tables.find((t) => t.id === seat.tableId);
  const rows = useMemo<PickRow[]>(() => {
    const toRows = (list: PlanFlatGuest[]): PickRow[] =>
      list.map((guest, index) => ({ kind: "guest", guest, cluster: clusterFlags(list, index, clusterRootOf) }));
    const { suggested, others } = query.trim()
      ? { suggested: [], others: guests }
      : splitSuggested(guests, table, props.assignments, clusterRootOf);
    if (suggested.length === 0) return toRows(guests);
    return [
      { kind: "head", key: "head-suggested", label: "Підходять за цей стіл" },
      ...toRows(suggested),
      ...(others.length ? [{ kind: "head" as const, key: "head-others", label: "Інші гості" }, ...toRows(others)] : []),
    ];
  }, [guests, clusterRootOf, query, table, props.assignments]);
  const badge = (filters.group !== "all" ? 1 : 0) + (filters.side !== "all" ? 1 : 0);

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={(row) => (row.kind === "head" ? row.key : row.guest.key)}
        style={styles.flex}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={
          <Toolbar
            query={query}
            onQueryChange={setQuery}
            chips={[]}
            badge={badge}
            idPrefix="seat-pick"
            groupColor={() => cabinet.surface}
            onOpenFilters={() => {
              setDraftFilters(filters);
              setFiltersOpen(true);
            }}
            onClearChip={() => undefined}
          />
        }
        ListEmptyComponent={
          <Text variant="body" color={cabinet.seatMuted} style={styles.empty}>
            Гостей не знайдено.
          </Text>
        }
        renderItem={({ item }) =>
          item.kind === "head" ? (
            <Text variant="sectionLabel" color={cabinet.seatMuted} style={styles.head}>
              {item.label.toUpperCase()}
            </Text>
          ) : (
            <PlanGuestRow
              guest={item.guest}
              cluster={item.cluster}
              seated={false}
              color={cabinet.surface}
              ownerName={ownerName}
              partnerName={partnerName}
              onPress={(key) => onPick(seat, key)}
              onMenu={onGuestMenu}
            />
          )
        }
      />
      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onApply={() => {
          props.onFiltersChange({ ...filters, group: draftFilters.group, side: draftFilters.side });
          setFiltersOpen(false);
        }}
        onReset={() => setDraftFilters({ ...draftFilters, group: "all", side: "all" })}
      >
        <View>
          <FilterSheetGroups
            sections={[...PICK_SECTIONS]}
            draft={draftFilters}
            onChange={setDraftFilters}
            counts={props.counts}
            namedGroups={props.namedGroups}
            tablesDraft={props.tablesDraft}
            tables={props.tables}
            sides={props.sides}
          />
        </View>
      </FiltersSheet>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x3,
  },
  head: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  empty: {
    marginVertical: spacing.x3,
    textAlign: "center",
  },
});
