// Бюджет — список (крок 2.5). Еталон: budget-page.tsx на мобілці (≤767px): шапка з валютою,
// пошуком і «+», три картки підсумків, «Фільтри / сортування», картки витрат.
// Відмінності від вебу: увесь список у FlashList (без «Показати більше»), pull-to-refresh.
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useScrollToTop } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  activeFilterCount,
  budgetTotals,
  EMPTY_FILTERS,
  FILTER_PAYERS,
  filterRows,
  filterSums,
  formatMoney,
  payerLabels,
  searchRows,
  SORT_OPTIONS,
  toRows,
  type BudgetFilters,
  type BudgetRowData,
  type Currency,
  type SortMode,
} from "@/components/budget/budget";
import { useEntryStagger } from "@/hooks/use-entry-stagger";
import { useListLayoutAnimation } from "@/hooks/use-list-layout-animation";
import { BudgetRow } from "@/components/budget/budget-row";
import { PLAN_CATEGORY_OPTIONS } from "@/components/checklist/checklist";
import { budgetKeys } from "@/components/budget/query-keys";
import { EmptyState } from "@/components/cabinet/empty-state";
import {
  FilterGroup,
  FiltersSheet,
  MobileFiltersBar,
  QuickAddButton,
  SearchButton,
} from "@/components/cabinet/list-controls";
import { PageHeader } from "@/components/cabinet/page-header";
import { SearchEmpty, SearchScreen } from "@/components/cabinet/search-screen";
import { SwipeableRow } from "@/components/cabinet/swipeable-row";
import { CardLink } from "@/components/overview/card-link";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { getBudget } from "@/lib/budget-api";
import { normalizeSearchText } from "@/lib/list-search";
import { brand, cabinet, fontScale, radii, spacing } from "@/theme";
import { duration, enterDown, stagger } from "@/theme/motion";
import { Button } from "@/ui/button";
import { ScreenGlow } from "@/ui/screen-glow";
import { Select } from "@/ui/select";
import { Text } from "@/ui/text";
import { AnimatedNumber } from "@/ui/animated-number";
import { ScreenSkeleton } from "@/ui/skeleton";

const emptyArt = require("../../../assets/images/empty-budget.png");

const CURRENCY_OPTIONS = [
  { value: "UAH", label: "UAH" },
  { value: "USD", label: "USD" },
] as const;

const ART = { width: "100%", maxWidth: 326, aspectRatio: 326 / 213 } as const; // Figma: ілюстрація на всю ширину картки
const CURRENCY_WIDTH = 86; // .cabinet-budget-currency-chip
const STAT_HEIGHT = 86;
const ROW_GAP = 4;

type BudgetScreenProps = {
  ownerName: string;
  partnerName: string;
  currency: Currency;
  onCurrencyChange: (currency: Currency) => void;
  onAdd: () => void;
  onMenu: (row: BudgetRowData) => void;
  onEdit: (row: BudgetRowData) => void;
  onDelete: (row: BudgetRowData) => void;
  /** Шторки вкладки: показуються над пошуком, коли він відкритий. */
  sheets?: ReactNode;
};

export function BudgetScreen({
  ownerName,
  partnerName,
  currency,
  onCurrencyChange,
  onAdd,
  onMenu,
  onEdit,
  onDelete,
  sheets,
}: BudgetScreenProps) {
  const query = useQuery({ queryKey: budgetKeys.page, queryFn: getBudget });

  const [filters, setFilters] = useState<BudgetFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<BudgetFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const rows = useMemo(() => toRows(query.data?.items ?? []), [query.data]);
  const totals = useMemo(() => budgetTotals(rows), [rows]);
  const sums = useMemo(() => filterSums(rows), [rows]);
  const filtered = useMemo(() => filterRows(rows, filters, sortMode), [rows, filters, sortMode]);
  const searchTerm = normalizeSearchText(searchQuery);
  const results = useMemo(() => searchRows(rows, searchTerm, sortMode), [rows, searchTerm, sortMode]);
  const labels = payerLabels(ownerName, partnerName);
  const money = (value: number) => formatMoney(value, currency);

  // Stagger лише на першу появу списку (до 8 рядків).
  const animateRows = useEntryStagger(query);
  // Повторний тап по активному табу — список нагору.
  const listRef = useRef<FlashListRef<BudgetRowData>>(null);
  useScrollToTop(listRef);
  // Додали, видалили, виконали, пересортували — рядки плавно з'їжджають на місця.
  useListLayoutAnimation(
    useMemo(() => filtered.map((row) => row.id), [filtered]),
    listRef,
  );
  const reduceMotion = useReducedMotion();

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  function renderRow(row: BudgetRowData, index: number, withStagger: boolean) {
    const card = (
      <SwipeableRow
        testID={`budget-swipe-${row.id}`}
        rowBackground={cabinet.background}
        actions={[
          { key: "edit", label: "Редагувати", icon: <EditIcon />, tone: "neutral", onPress: () => onEdit(row) },
          {
            key: "delete",
            label: "Видалити",
            icon: <TrashIcon color={cabinet.surface} />,
            tone: "danger",
            onPress: () => onDelete(row),
          },
        ]}
      >
        <BudgetRow row={row} currency={currency} ownerName={ownerName} partnerName={partnerName} onMenu={onMenu} />
      </SwipeableRow>
    );
    if (!withStagger || index >= stagger.max) return card;
    return (
      <Animated.View entering={enterDown(reduceMotion, duration.base, index * stagger.step)}>
        {card}
      </Animated.View>
    );
  }

  if (query.isPending) return <ScreenSkeleton label="Завантажуємо бюджет…" />;

  if (!query.data) {
    const needWedding = query.error?.message.toLowerCase().includes("весілля") ?? false;
    return (
      <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-budget">
        <ScreenGlow />
        <View style={styles.padded}>
          <PageHeader title="Бюджет" compact />
          {needWedding ? (
            <EmptyState
              variant="soft"
              description="Спочатку збережи дату весілля в огляді — тоді відкриється бюджет."
              actions={<CardLink href="/">До огляду</CardLink>}
            />
          ) : (
            <EmptyState
              title="Проблеми на сервері"
              description={query.error?.message}
              actions={
                <Button tone="ink" size="m" testID="budget-retry" onPress={() => void query.refetch()}>
                  Спробувати ще
                </Button>
              }
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const filtersCount = activeFilterCount(filters);
  const hasRows = rows.length > 0;

  const header = (
    <View style={styles.listHeader}>
      <PageHeader
        title="Бюджет"
        compact
        actions={
          hasRows ? (
            // Figma Frame 296: у Бюджеті три кнопки, тож між ними 16 (на інших табах 24)
            <View style={styles.headerActions}>
              <View style={styles.currency}>
                <Select
                  variant="outline"
                  label="Валюта"
                  value={currency}
                  options={CURRENCY_OPTIONS}
                  onChange={onCurrencyChange}
                  testID="budget-currency"
                />
              </View>
              <SearchButton
                label="Пошук витрат"
                testID="budget-search"
                onPress={() => {
                  setSearchQuery("");
                  setSearchOpen(true);
                }}
              />
              <QuickAddButton label="Внести витрату" testID="budget-add" onPress={onAdd} />
            </View>
          ) : null
        }
      />
      {hasRows ? (
        <MobileFiltersBar
            onOpenFilters={() => {
              setDraft(filters);
              setFiltersOpen(true);
            }}
            activeFilterCount={filtersCount}
            sortValue={sortMode}
            onSortChange={setSortMode}
            sortOptions={SORT_OPTIONS}
          />
      ) : null}
    </View>
  );
  // Підсумки гортаються разом зі списком; закріплені лише назва, кнопки й фільтри.
  const stats = hasRows ? (
    <View style={styles.stats}>
      <Stat value={totals.current} format={money} label="Поточна вартість весілля" testID="budget-total" />
      <Stat value={totals.spent} format={money} label="Витрачено" testID="budget-spent" />
      <Stat value={totals.plannedLeft} format={money} label="Ще до сплати заплановано" testID="budget-left" />
    </View>
  ) : null;

  const empty = <EmptyState variant="soft" description="Немає витрат у цьому фільтрі." />;

  // Figma mobile-budget-empty-state: ілюстрація над заголовком, картка на всю висоту (як Гості).
  if (!hasRows) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-budget">
        <ScreenGlow />
        <View style={styles.emptyPage}>
          {header}
          <EmptyState
            testID="budget-empty"
            fill
            title="Почнемо рахувати весільні витрати?"
            art={<Image source={emptyArt} style={ART} contentFit="contain" accessible={false} />}
            description={
              <Text color={cabinet.textSubtle} style={styles.center}>
                Додавайте заплановані та фактичні витрати. Ми автоматично покажемо суму, допоможемо розбити платежі по
                категоріях та підкажемо статус оплати.
              </Text>
            }
            actions={
              <Button tone="ink" size="m" fullWidth testID="budget-empty-add" onPress={onAdd}>
                Внести витрати
              </Button>
            }
          />
        </View>
        {sheets}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-budget">
      <ScreenGlow />
      <View style={styles.fixedHeader}>{header}</View>
      <FlashList
        ref={listRef}
        // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
        maintainVisibleContentPosition={{ disabled: true }}
        data={filtered}
        keyExtractor={(row) => row.id}
        extraData={`${currency} ${ownerName} ${partnerName}`}
        renderItem={({ item, index }) => renderRow(item, index, animateRows.current)}
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={stats}
        ListEmptyComponent={empty}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={brand.wine}
            colors={[brand.wine]}
          />
        }
        testID="budget-list"
      />

      <SearchScreen
        open={searchOpen}
        sheets={searchOpen ? sheets : null}
        value={searchQuery}
        onChange={setSearchQuery}
        onClose={() => {
          setSearchQuery("");
          setSearchOpen(false);
        }}
        placeholder="Пошук витрат"
      >
        {searchTerm ? (
          results.length === 0 ? (
            <SearchEmpty query={searchQuery} itemsLabel="витрат" />
          ) : (
            <FlashList
              // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
              maintainVisibleContentPosition={{ disabled: true }}
              data={results}
              keyExtractor={(row) => row.id}
              extraData={currency}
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
          title="Статус"
          items={[
            { id: "all", label: "Всі", count: money(sums.status.all) },
            { id: "paid", label: "Сплачено", count: money(sums.status.paid) },
            { id: "unpaid", label: "Ще до сплати", count: money(sums.status.unpaid) },
          ]}
          active={draft.status}
          onChange={(id) => setDraft((d) => ({ ...d, status: id as BudgetFilters["status"] }))}
        />
        <FilterGroup
          title="Категорія"
          items={[
            { id: "all", label: "Всі", count: money(sums.category.all) },
            ...PLAN_CATEGORY_OPTIONS.map(({ value, label }) => ({ id: value, label, count: money(sums.category[value]) })),
          ]}
          active={draft.category}
          onChange={(id) => setDraft((d) => ({ ...d, category: id as BudgetFilters["category"] }))}
        />
        <FilterGroup
          title="Хто оплачує"
          items={[
            { id: "all", label: "Всі", count: money(sums.payer.all) },
            ...FILTER_PAYERS.map((id) => ({ id, label: labels[id], count: money(sums.payer[id]) })),
          ]}
          active={draft.payer}
          onChange={(id) => setDraft((d) => ({ ...d, payer: id as BudgetFilters["payer"] }))}
        />
      </FiltersSheet>
    </SafeAreaView>
  );
}

/** .cabinet-budget-stat: сума в один рядок (зменшується, а не переноситься, як у вебі). */
type StatProps = { value: number; format: (value: number) => string; label: string; testID: string };

/** Сума докручується до нового значення, коли додали чи змінили витрату. */
function Stat({ value, format, label, testID }: StatProps) {
  return (
    <View style={styles.stat}>
      <AnimatedNumber variant="budgetStat" value={value} format={format} numberOfLines={1} adjustsFontSizeToFit testID={testID} />
      {/* Три картки в ряд: довше слово з великим шрифтом рвалося б посередині */}
      <Text variant="segmentS" color={cabinet.black} maxFontSizeMultiplier={fontScale.fixed}>
        {label}
      </Text>
    </View>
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
  listHeader: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  fixedHeader: {
    paddingHorizontal: spacing.xl,
  },
  currency: {
    width: CURRENCY_WIDTH,
    flexDirection: "row",
  },
  stats: {
    flexDirection: "row",
    gap: spacing.xs,
    marginBottom: spacing.lg,
  },
  stat: {
    flex: 1,
    minHeight: STAT_HEIGHT,
    gap: spacing.xs, // Figma Budget Card: сума → підпис 4
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  listContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x5,
  },
  searchContent: {
    paddingTop: spacing.x3,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x6,
  },
  rowGap: {
    height: ROW_GAP,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  emptyPage: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  center: {
    alignSelf: "stretch",
    textAlign: "center",
  },
});
