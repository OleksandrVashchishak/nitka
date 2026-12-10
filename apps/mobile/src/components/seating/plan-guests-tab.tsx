// Таб «Список гостей» плану (.seat-plan-panel на мобілці вебу): пошук, «Фільтри» зі шторкою,
// чипи активних фільтрів, список гостей з аватаркою місця (колір групи + ініціали або пунктир),
// дитиною, статусом RSVP і стороною. Тап по рядку або ⋮ — шторка дій з гостем.
import { memo, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, TextInput, View } from "react-native";

import { FilterGroup, FiltersSheet } from "@/components/cabinet/list-controls";
import { ResponsibleAvatar, ResponsibleAvatarDuo } from "@/components/cabinet/responsible-avatar";
import { BabyIcon, FiltersIcon, MoreIcon, SearchIcon } from "@/icons/list-icons";
import { PlanPendingIcon, PlanSeatedIcon } from "@/icons/seating-icons";
import { haptics } from "@/lib/haptics";
import type { SeatingGuestGroup, SeatingTablesDraft } from "@/lib/seating-draft";
import { clusterFlags, type ClusterFlags } from "@/lib/seating-guests";
import {
  NO_PLAN_FILTERS,
  seatInitials,
  type PlanFilterCounts,
  type PlanFilters,
  type PlanFlatGuest,
  type PlanSeatFilter,
  type PlanSideFilter,
  type PlanTable,
} from "@/lib/seating-plan";
import { brand, cabinet, families, fontScale, radii, spacing, typography } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import type { FilterChip } from "./seating-plan-view-state";

const FIELD_HEIGHT = 35; // .seat-plan-search / .seat-plan-filters-btn на мобілці
const AVATAR = 32;
const ROW_MIN = 52;
const CHIP_HEIGHT = 26;
const CHIP_DOT = 16;
const BADGE = 18;
const LINK_BAR = 7;
const LINK_OUT = 4;
const ROW_GAP = 4;

type Props = {
  guests: PlanFlatGuest[];
  seatedKeys: Set<string>;
  colorOf: (guestKey: string) => string;
  clusterRootOf: (guest: PlanFlatGuest) => string | null;
  query: string;
  onQueryChange: (query: string) => void;
  filters: PlanFilters;
  onFiltersChange: (filters: PlanFilters) => void;
  chips: FilterChip[];
  groupColor: (groupId: string) => string;
  counts: PlanFilterCounts;
  namedGroups: SeatingGuestGroup[];
  tablesDraft: SeatingTablesDraft;
  tables: PlanTable[];
  sides: { bride: string; groom: string };
  ownerName: string;
  partnerName: string;
  refreshing: boolean;
  onRefresh: () => void;
  /** Тап по рядку або ⋮ — шторка дій з гостем. */
  onGuestPress: (key: string) => void;
};

export function PlanGuestsTab(props: Props) {
  const { guests, seatedKeys, colorOf, clusterRootOf, ownerName, partnerName } = props;
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<PlanFilters>(NO_PLAN_FILTERS);

  function openFilters() {
    setDraftFilters(props.filters);
    setSheetOpen(true);
  }

  const rows = useMemo(
    () => guests.map((guest, index) => ({ guest, cluster: clusterFlags(guests, index, clusterRootOf) })),
    [guests, clusterRootOf],
  );

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.guest.key}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} />}
        ListHeaderComponent={
          <Toolbar
            query={props.query}
            onQueryChange={props.onQueryChange}
            chips={props.chips}
            groupColor={props.groupColor}
            onOpenFilters={openFilters}
            onClearChip={(chip) => props.onFiltersChange({ ...props.filters, [chip.filter]: "all" })}
          />
        }
        renderItem={({ item }) => (
          <PlanGuestRow
            guest={item.guest}
            cluster={item.cluster}
            seated={seatedKeys.has(item.guest.key)}
            color={colorOf(item.guest.key)}
            ownerName={ownerName}
            partnerName={partnerName}
            onPress={props.onGuestPress}
            onMenu={props.onGuestPress}
          />
        )}
      />
      <FiltersSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onApply={() => {
          props.onFiltersChange(draftFilters);
          setSheetOpen(false);
        }}
        onReset={() => setDraftFilters(NO_PLAN_FILTERS)}
      >
        <FilterSheetGroups
          draft={draftFilters}
          onChange={setDraftFilters}
          counts={props.counts}
          namedGroups={props.namedGroups}
          tablesDraft={props.tablesDraft}
          tables={props.tables}
          sides={props.sides}
        />
      </FiltersSheet>
    </>
  );
}

type ToolbarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  chips: FilterChip[];
  groupColor: (groupId: string) => string;
  onOpenFilters: () => void;
  onClearChip: (chip: FilterChip) => void;
  /** Число на «Фільтри» (за замовчуванням — скільки чипів). */
  badge?: number;
  /** Префікс testID: seat-plan (список) / seat-pick («Посадити»). */
  idPrefix?: string;
};

export function Toolbar({
  query,
  onQueryChange,
  chips,
  groupColor,
  onOpenFilters,
  onClearChip,
  badge = chips.length,
  idPrefix = "seat-plan",
}: ToolbarProps) {
  const active = badge > 0;
  return (
    <View style={styles.toolbarWrap}>
      <View style={styles.toolbar}>
        <View style={styles.search}>
          <SearchIcon />
          <TextInput
            maxFontSizeMultiplier={fontScale.input}
            value={query}
            onChangeText={onQueryChange}
            placeholder="Пошук гостей"
            placeholderTextColor={brand.ink}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
            style={styles.searchInput}
            testID={`${idPrefix}-search`}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          testID={`${idPrefix}-filters`}
          style={[styles.filtersButton, active && styles.filtersButtonActive]}
          onPress={onOpenFilters}
        >
          <FiltersIcon />
          <Text variant="seatPlanControl">Фільтри</Text>
          {active ? (
            <View style={styles.badge}>
              <Text variant="avatar" color={cabinet.surface}>
                {badge}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>
      {chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((chip) => (
            <Pressable
              key={chip.filter}
              accessibilityRole="button"
              accessibilityLabel={`Скинути фільтр: ${chip.label}`}
              testID={`seat-plan-chip-${chip.filter}`}
              style={[styles.chip, chip.groupId && styles.chipGroup]}
              onPress={() => {
                haptics.selection();
                onClearChip(chip);
              }}
            >
              {chip.groupId ? <View style={[styles.chipDot, { backgroundColor: groupColor(chip.groupId) }]} /> : null}
              <Text variant="seatPlanChip">{chip.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

type RowProps = {
  guest: PlanFlatGuest;
  cluster: ClusterFlags;
  seated: boolean;
  color: string;
  ownerName: string;
  partnerName: string;
  /** Тап по рядку: у списку — шторка гостя, у «Посадити» — посадка. */
  onPress?: (key: string) => void;
  /** ⋮ «Дії з гостем». */
  onMenu?: (key: string) => void;
};

export const PlanGuestRow = memo(function PlanGuestRow({
  guest,
  cluster,
  seated,
  color,
  ownerName,
  partnerName,
  onPress,
  onMenu,
}: RowProps) {
  const Wrap = onPress ? Pressable : View;
  return (
    <Wrap
      style={styles.rowWrap}
      testID={`seat-plan-guest-${guest.key}`}
      {...(onPress ? { accessibilityRole: "button" as const, onPress: () => onPress(guest.key) } : null)}
    >
      {cluster.linked ? (
        <View
          style={[
            styles.linkBar,
            cluster.start && !cluster.end && styles.linkStart,
            cluster.mid && !cluster.end && styles.linkMid,
            cluster.end && !cluster.start && styles.linkEnd,
            cluster.start && cluster.end && styles.linkSingle,
          ]}
        />
      ) : null}
      <View style={styles.row} accessibilityLabel={`${guest.name}${seated ? ", посаджено" : ", без місця"}`}>
        <View style={[styles.avatar, seated ? { backgroundColor: color } : styles.avatarEmpty]}>
          {seated ? (
            <Text variant="seatPlanInitials" color={cabinet.surface}>
              {seatInitials(guest.name)}
            </Text>
          ) : null}
        </View>
        <Text variant="seatPlanGuest" numberOfLines={1} style={styles.name}>
          {guest.name}
        </Text>
        <View style={styles.meta}>
          {guest.isChild ? (
            <View accessibilityLabel="Дитина">
              <BabyIcon />
            </View>
          ) : null}
          {guest.rsvpStatus === "YES" ? (
            <View accessibilityLabel="Підтверджено">
              <PlanSeatedIcon />
            </View>
          ) : guest.rsvpStatus === "PENDING" ? (
            <View accessibilityLabel="Ще немає відповіді">
              <PlanPendingIcon />
            </View>
          ) : null}
          {guest.side === "BRIDE" || guest.side === "GROOM" ? (
            <ResponsibleAvatar
              name={guest.side === "GROOM" ? partnerName : ownerName}
              tone={guest.side === "GROOM" ? "partner" : "owner"}
            />
          ) : guest.side ? (
            <ResponsibleAvatarDuo ownerName={ownerName} partnerName={partnerName} />
          ) : null}
          {onMenu ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Дії з гостем"
              testID={`seat-plan-guest-more-${guest.key}`}
              hitSlop={spacing.md}
              onPress={() => onMenu(guest.key)}
            >
              <MoreIcon size={14} />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Wrap>
  );
});

export type FilterSection = keyof PlanFilters;

type SheetGroupsProps = {
  /** Які групи показати (у «Посадити» — лише групи й сторона). */
  sections?: FilterSection[];
  draft: PlanFilters;
  onChange: (filters: PlanFilters) => void;
  counts: PlanFilterCounts;
  namedGroups: SeatingGuestGroup[];
  tablesDraft: SeatingTablesDraft;
  tables: PlanTable[];
  sides: { bride: string; groom: string };
};

const ALL_SECTIONS: FilterSection[] = ["seat", "group", "side", "table"];

export function FilterSheetGroups({
  sections = ALL_SECTIONS,
  draft,
  onChange,
  counts,
  namedGroups,
  tablesDraft,
  tables,
  sides,
}: SheetGroupsProps) {
  const show = (section: FilterSection) => sections.includes(section);
  return (
    <>
      {show("seat") ? (
        <FilterGroup
          title="Посадка"
          items={[
            { id: "all", label: "Всі", count: counts.seat.all },
            { id: "seated", label: "Посаджені", count: counts.seat.seated },
            {
              id: "unseated",
              label: "Не посаджені",
              count: counts.seat.unseated,
            },
          ]}
          active={draft.seat}
          onChange={(id) => onChange({ ...draft, seat: id as PlanSeatFilter })}
        />
      ) : null}
      {show("group") ? (
        <FilterGroup
          title="Групи"
          items={[
            { id: "all", label: "Всі", count: counts.group.all ?? 0 },
            ...namedGroups.map((g) => ({
              id: g.id,
              label: g.name,
              count: counts.group[g.id] ?? 0,
            })),
            ...(tablesDraft.hasPresidium
              ? [
                  {
                    id: "presidium",
                    label: "Президіум",
                    count: counts.group.presidium ?? 0,
                  },
                ]
              : []),
            ...(tablesDraft.hasKidsTable
              ? [
                  {
                    id: "kids",
                    label: "Дитячий стіл",
                    count: counts.group.kids ?? 0,
                  },
                ]
              : []),
          ]}
          active={draft.group}
          onChange={(id) => onChange({ ...draft, group: id })}
        />
      ) : null}
      {show("side") ? (
        <FilterGroup
          title="Гості"
          items={[
            { id: "all", label: "Всі", count: counts.side.all },
            { id: "BRIDE", label: sides.bride, count: counts.side.BRIDE },
            { id: "GROOM", label: sides.groom, count: counts.side.GROOM },
            { id: "BOTH", label: "Спільні", count: counts.side.BOTH },
          ]}
          active={draft.side}
          onChange={(id) => onChange({ ...draft, side: id as PlanSideFilter })}
        />
      ) : null}
      {show("table") ? (
        <FilterGroup
          title="Столи"
          items={[
            { id: "all", label: "Всі", count: counts.table.all ?? 0 },
            ...tables.map((t, i) => ({
              id: t.id,
              label: t.label || String(i + 1),
              count: counts.table[t.id] ?? 0,
            })),
          ]}
          active={draft.table}
          onChange={(id) => onChange({ ...draft, table: id })}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x3,
  },
  toolbarWrap: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  search: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.md,
    backgroundColor: cabinet.glassField,
  },
  searchInput: {
    flex: 1,
    height: FIELD_HEIGHT,
    padding: 0,
    color: brand.ink,
    fontFamily: families.sansMedium,
    fontSize: typography.seatPlanChip.fontSize,
  },
  filtersButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.md,
    backgroundColor: cabinet.glassField,
  },
  filtersButtonActive: {
    backgroundColor: brand.lime,
    borderColor: cabinet.line,
  },
  badge: {
    minWidth: BADGE,
    height: BADGE,
    paddingHorizontal: spacing.xs,
    borderRadius: BADGE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.ink,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: CHIP_HEIGHT,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: cabinet.seatPlanChipBorder,
    borderRadius: CHIP_HEIGHT / 2,
    backgroundColor: cabinet.surface,
  },
  chipGroup: {
    borderColor: brand.ink,
  },
  chipDot: {
    width: CHIP_DOT,
    height: CHIP_DOT,
    borderRadius: CHIP_DOT / 2,
  },
  rowWrap: {
    marginBottom: ROW_GAP,
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  linkBar: {
    position: "absolute",
    left: -LINK_OUT,
    top: 0,
    bottom: 0,
    width: LINK_BAR,
    backgroundColor: cabinet.seatLinked,
  },
  linkStart: { bottom: -ROW_GAP, borderTopLeftRadius: radii.sm },
  linkMid: { top: -ROW_GAP, bottom: -ROW_GAP },
  linkEnd: { top: -ROW_GAP, borderBottomLeftRadius: radii.sm },
  linkSingle: {
    borderTopLeftRadius: radii.sm,
    borderBottomLeftRadius: radii.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: ROW_MIN,
    paddingVertical: spacing.lg,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarEmpty: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: brand.ink,
    backgroundColor: cabinet.surface,
  },
  name: {
    flex: 1,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
