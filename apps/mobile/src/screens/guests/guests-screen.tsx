// Гості — список (крок 1.5). Еталон: apps/web/src/components/guests-page.tsx на мобілці
// (≤768px): шапка «Гості (N)» + пошук + додати, панель «Фільтри / сортування», рядки.
// Відмінності від вебу: увесь список одразу у FlashList (без «Показати більше»),
// pull-to-refresh, фільтри й сортування — у шторках.
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useScrollToTop } from "expo-router";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useEntryStagger } from "@/hooks/use-entry-stagger";
import { useListLayoutAnimation } from "@/hooks/use-list-layout-animation";
import { EmptyState } from "@/components/cabinet/empty-state";
import { SwipeableRow } from "@/components/cabinet/swipeable-row";
import {
  FilterGroup,
  FiltersSheet,
  MobileFiltersBar,
  QuickAddButton,
  SearchButton,
} from "@/components/cabinet/list-controls";
import { PageHeader } from "@/components/cabinet/page-header";
import { SearchEmpty, SearchScreen } from "@/components/cabinet/search-screen";
import {
  activeFilterCount,
  countGuests,
  EMPTY_FILTERS,
  filterGuests,
  searchGuests,
  SORT_OPTIONS,
  type GuestFilters,
  type SortMode,
} from "@/components/guests/guest-list";
import { GuestRow } from "@/components/guests/guest-row";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { useCoupleNames } from "@/hooks/use-couple-names";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { getGuestList, type Guest } from "@/lib/guests-api";
import { normalizeSearchText } from "@/lib/list-search";
import { uaGuestsOfLabel } from "@/lib/ua-name-case";
import { brand, cabinet, spacing } from "@/theme";
import { duration, enterDown, stagger } from "@/theme/motion";
import { Button } from "@/ui/button";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";
import { ScreenSkeleton } from "@/ui/skeleton";

const emptyArt = require("../../../assets/images/guests-empty.svg");
// .cabinet-guests-empty-art 310×202; на вузьких екранах стискається разом із карткою
const ART = { width: "100%", maxWidth: 310, aspectRatio: 310 / 202, marginBottom: spacing.lg } as const; // 20 + 12 = 32 до заголовка, як у вебі
const ROW_GAP = spacing.xs; // .cabinet-guests-list gap 4px

type GuestsScreenProps = {
  /** Відкрити форму «Додати гостя» (крок 1.6) */
  onAdd?: () => void;
  /** Меню рядка (крок 1.6) */
  onGuestMenu?: (guest: Guest) => void;
  /** Дії свайпу по рядку — ті самі, що в меню */
  onEdit?: (guest: Guest) => void;
  onDelete?: (guest: Guest) => void;
  /** Шторки вкладки: показуються над пошуком, коли він відкритий. */
  sheets?: ReactNode;
};

export function GuestsScreen({ onAdd, onGuestMenu, onEdit, onDelete, sheets }: GuestsScreenProps) {
  const query = useQuery({ queryKey: guestsQueryKey, queryFn: getGuestList });
  const { ownerName, partnerName } = useCoupleNames();

  const [filters, setFilters] = useState<GuestFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<GuestFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const guests = useMemo(() => query.data?.guests ?? [], [query.data]);
  const filtered = useMemo(() => filterGuests(guests, filters, sortMode), [guests, filters, sortMode]);
  const searchTerm = normalizeSearchText(searchQuery);
  const results = useMemo(() => searchGuests(guests, searchTerm, sortMode), [guests, searchTerm, sortMode]);
  const counts = useMemo(() => countGuests(guests), [guests]);

  // Stagger лише на першу появу списку (до 8 рядків), пошук і фільтри не анімуються.
  const animateRows = useEntryStagger(query);
  // Повторний тап по активному табу — список нагору.
  const listRef = useRef<FlashListRef<Guest>>(null);
  useScrollToTop(listRef);
  // Додали, видалили, виконали, пересортували — рядки плавно з'їжджають на місця.
  useListLayoutAnimation(
    useMemo(() => filtered.map((guest) => guest.id), [filtered]),
    listRef,
  );
  const reduceMotion = useReducedMotion();

  function openFilters() {
    setDraft(filters);
    setFiltersOpen(true);
  }

  function renderRow(guest: Guest, index: number, withStagger: boolean) {
    const plain = <GuestRow guest={guest} ownerName={ownerName} partnerName={partnerName} onMenu={onGuestMenu} />;
    const row =
      onEdit && onDelete ? (
        <SwipeableRow
          testID={`guest-swipe-${guest.id}`}
          rowBackground={cabinet.background}
          actions={[
            { key: "edit", label: "Редагувати", icon: <EditIcon />, tone: "neutral", onPress: () => onEdit(guest) },
            {
              key: "delete",
              label: "Видалити",
              icon: <TrashIcon color={cabinet.surface} />,
              tone: "danger",
              onPress: () => onDelete(guest),
            },
          ]}
        >
          {plain}
        </SwipeableRow>
      ) : (
        plain
      );
    if (!withStagger || index >= stagger.max) return row;
    return (
      <Animated.View entering={enterDown(reduceMotion, duration.base, index * stagger.step)}>
        {row}
      </Animated.View>
    );
  }

  if (query.isPending) return <ScreenSkeleton label="Завантажуємо гостей…" />;

  if (query.isError) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe}>
        <ScreenGlow />
        <View style={styles.padded}>
          <PageHeader title="Гості" />
          <EmptyState
            title="Проблеми на сервері"
            description={query.error.message}
            actions={
              <Button tone="ink" size="m" testID="guests-retry" onPress={() => void query.refetch()}>
                Спробувати ще
              </Button>
            }
          />
        </View>
      </SafeAreaView>
    );
  }

  const filtersCount = activeFilterCount(filters);
  const title = guests.length > 0 ? `Гості (${filtered.length})` : "Гості";

  const header = (
    <View style={styles.listHeader}>
      <PageHeader
        title={title}
        actions={
          guests.length > 0 ? (
            <>
              <SearchButton
                label="Пошук гостей"
                testID="guests-search"
                onPress={() => {
                  setSearchQuery("");
                  setSearchOpen(true);
                }}
              />
              {onAdd ? <QuickAddButton label="Додати гостя" testID="guests-add" onPress={onAdd} /> : null}
            </>
          ) : null
        }
      />
      {guests.length > 0 ? (
        <MobileFiltersBar
          onOpenFilters={openFilters}
          activeFilterCount={filtersCount}
          sortValue={sortMode}
          onSortChange={setSortMode}
          sortOptions={SORT_OPTIONS}
        />
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-guests">
      <ScreenGlow />
      {guests.length === 0 ? (
        <View style={styles.emptyPage}>
          {header}
          <EmptyState
            title="Внесіть своїх перших гостей"
            testID="guests-empty"
            fill
            art={<Image source={emptyArt} style={ART} contentFit="contain" accessible={false} />}
            description={
              <Text color={cabinet.textSubtle} style={styles.center}>
                Єдиний список гостей для вас обох. Всі контакти, статуси запрошень, деталі щодо гостей - в одному
                місці.
              </Text>
            }
            actions={
              onAdd ? (
                <Button tone="ink" size="m" fullWidth testID="guests-empty-add" onPress={onAdd}>
                  Додати гостей
                </Button>
              ) : null
            }
          />
        </View>
      ) : (
        <>
          {/* Шапка (назва, кнопки, фільтри) закріплена над списком — гортаються лише гості. */}
          <View style={styles.fixedHeader}>{header}</View>
          <FlashList
        ref={listRef}
          // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
          maintainVisibleContentPosition={{ disabled: true }}
          data={filtered}
          keyExtractor={(guest) => guest.id}
          renderItem={({ item, index }) => renderRow(item, index, animateRows.current)}
          ItemSeparatorComponent={RowGap}
          ListEmptyComponent={<EmptyState variant="soft" description="Немає гостей у цьому фільтрі." />}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              onRefresh={() => void query.refetch()}
              tintColor={brand.wine}
              colors={[brand.wine]}
            />
          }
          testID="guests-list"
        />
        </>
      )}

      <SearchScreen
        open={searchOpen}
        sheets={searchOpen ? sheets : null}
        value={searchQuery}
        onChange={setSearchQuery}
        onClose={() => {
          setSearchQuery("");
          setSearchOpen(false);
        }}
        placeholder="Пошук гостей"
      >
        {searchTerm ? (
          results.length === 0 ? (
            <SearchEmpty query={searchQuery} itemsLabel="гостей" />
          ) : (
            <FlashList
              // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
              maintainVisibleContentPosition={{ disabled: true }}
              data={results}
              keyExtractor={(guest) => guest.id}
              renderItem={({ item, index }) => renderRow(item, index, false)}
              ItemSeparatorComponent={RowGap}
              contentContainerStyle={styles.searchContent}
              keyboardShouldPersistTaps="handled"
              testID="search-results"
            />
          )
        ) : null}
      </SearchScreen>
      {searchOpen ? null : sheets}

      <FiltersSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        onApply={() => {
          setFilters(draft);
          setFiltersOpen(false);
        }}
        onReset={() => setDraft(EMPTY_FILTERS)}
      >
        <FilterGroup
          title="Чиї гості"
          items={[
            { id: "all", label: "Всі", count: counts.side.all },
            { id: "BRIDE", label: uaGuestsOfLabel(ownerName, "нареченої"), count: counts.side.BRIDE },
            { id: "GROOM", label: uaGuestsOfLabel(partnerName, "нареченого"), count: counts.side.GROOM },
          ]}
          active={draft.side}
          onChange={(id) => setDraft((d) => ({ ...d, side: id as GuestFilters["side"] }))}
        />
        <FilterGroup
          title="Статус запрошення"
          items={[
            { id: "all", label: "Всі", count: counts.invite.all },
            { id: "not_invited", label: "Не запрошені", count: counts.invite.not_invited },
            { id: "invited", label: "Запрошені", count: counts.invite.invited },
          ]}
          active={draft.invite}
          onChange={(id) => setDraft((d) => ({ ...d, invite: id as GuestFilters["invite"] }))}
        />
        <FilterGroup
          title="Результат запрошення"
          items={[
            { id: "all", label: "Всі", count: counts.rsvp.all },
            { id: "YES", label: "Прийдуть", count: counts.rsvp.YES },
            { id: "NO", label: "Відмовили", count: counts.rsvp.NO },
            { id: "MAYBE", label: "Можливо прийдуть", count: counts.rsvp.MAYBE },
            { id: "PENDING", label: "Ще не відповіли", count: counts.rsvp.PENDING },
          ]}
          active={draft.rsvp}
          onChange={(id) => setDraft((d) => ({ ...d, rsvp: id as GuestFilters["rsvp"] }))}
        />
        <FilterGroup
          title="Вік"
          items={[
            { id: "all", label: "Всі", count: counts.age.all },
            { id: "adult", label: "Дорослі", count: counts.age.adult },
            { id: "child", label: "Діти", count: counts.age.child },
          ]}
          active={draft.age}
          onChange={(id) => setDraft((d) => ({ ...d, age: id as GuestFilters["age"] }))}
        />
      </FiltersSheet>
    </SafeAreaView>
  );
}

function RowGap() {
  return <View style={styles.rowGap} />;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  padded: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },
  /* відступ зверху вже дає listHeader — як у FlashList на інших табах */
  emptyPage: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  listHeader: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  fixedHeader: {
    paddingHorizontal: spacing.xl,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x5,
  },
  searchContent: {
    paddingTop: spacing.x3,
    paddingBottom: spacing.x6,
  },
  rowGap: {
    height: ROW_GAP,
  },
  center: {
    textAlign: "center",
  },
});
