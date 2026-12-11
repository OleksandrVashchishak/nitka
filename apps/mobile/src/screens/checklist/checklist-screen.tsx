// Завдання — список (крок 2.4). Еталон: couple-checklist-page.tsx на мобілці (≤767px):
// шапка «Завдання» + пошук + додати, панель «Фільтри / сортування», банер «Запросіть …»,
// рядки задач, банер «Розумне планування весілля». Прогрес і заголовок списку в адаптиві приховані.
// Відмінності від вебу: увесь список одразу у FlashList (без «Показати більше»), pull-to-refresh.
import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useQuery } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Pressable, RefreshControl, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { useEntryStagger } from "@/hooks/use-entry-stagger";
import { useListLayoutAnimation } from "@/hooks/use-list-layout-animation";
import { EmptyState } from "@/components/cabinet/empty-state";
import {
  FilterGroup,
  FiltersSheet,
  MobileFiltersBar,
  QuickAddButton,
  SearchButton,
  SmartPlanningButton,
} from "@/components/cabinet/list-controls";
import { PageHeader } from "@/components/cabinet/page-header";
import { SearchEmpty, SearchScreen } from "@/components/cabinet/search-screen";
import { SwipeableRow } from "@/components/cabinet/swipeable-row";
import {
  activeFilterCount,
  CHECKLIST_SOON_DAYS,
  countRows,
  doneIds,
  EMPTY_FILTERS,
  filterRows,
  searchRows,
  SORT_OPTIONS,
  toRows,
  TYPE_OPTIONS,
  type ChecklistFilters,
  type ChecklistRow,
  type SortMode,
} from "@/components/checklist/checklist";
import { TASK_ROW_GAP, TaskRow } from "@/components/overview/task-row";
import { weddingQueryKey } from "@/hooks/use-couple-names";
import { EditIcon, TrashIcon } from "@/icons/row-icons";
import { getMyWedding, type WeddingTask } from "@/lib/dashboard-api";
import { normalizeSearchText } from "@/lib/list-search";
import { brand, cabinet, spacing } from "@/theme";
import { duration, enterDown, stagger } from "@/theme/motion";
import { Button } from "@/ui/button";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";
import { ScreenSkeleton } from "@/ui/skeleton";

type ChecklistScreenProps = {
  ownerName: string;
  partnerName: string;
  onAdd: () => void;
  onSmartPlanning: () => void;
  /** Банер закрито — показуємо кнопку розумного планування в шапці. */
  showSmartPlanningButton?: boolean;
  onToggle: (task: WeddingTask, done: boolean) => void;
  onTaskMenu: (task: WeddingTask) => void;
  onEdit: (task: WeddingTask) => void;
  onDelete: (task: WeddingTask) => void;
  /** Шторки вкладки: показуються над пошуком, коли він відкритий. */
  sheets?: ReactNode;
  /** Банер «Запросіть …» (над списком) */
  inviteBanner?: ReactNode;
  /** Банер розумного планування (під списком) */
  smartBanner?: ReactNode;
};

export function ChecklistScreen({
  ownerName,
  partnerName,
  onAdd,
  onSmartPlanning,
  showSmartPlanningButton,
  onToggle,
  onTaskMenu,
  onEdit,
  onDelete,
  inviteBanner,
  smartBanner,
  sheets,
}: ChecklistScreenProps) {
  const query = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });

  const [filters, setFilters] = useState<ChecklistFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<ChecklistFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("urgent");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Виконані на момент завантаження (і pull-to-refresh) — внизу; під час роботи порядок не стрибає.
  const [doneOnLoad, setDoneOnLoad] = useState<ReadonlySet<string> | null>(
    null,
  );
  const tasks = useMemo(() => query.data?.tasks ?? [], [query.data]);
  // Перші дані — запам'ятовуємо під час рендеру (без зайвого проходу через ефект).
  if (query.data && doneOnLoad === null)
    setDoneOnLoad(doneIds(query.data.tasks));

  const done = doneOnLoad ?? EMPTY_SET;
  const rows = useMemo(() => toRows(tasks), [tasks]);
  const filtered = useMemo(
    () => filterRows(rows, filters, sortMode, done),
    [rows, filters, sortMode, done],
  );
  const searchTerm = normalizeSearchText(searchQuery);
  const results = useMemo(
    () => searchRows(rows, searchTerm, sortMode, done),
    [rows, searchTerm, sortMode, done],
  );
  const counts = useMemo(() => countRows(rows), [rows]);

  // Stagger лише на першу появу списку (до 8 рядків), пошук і фільтри не анімуються.
  const animateRows = useEntryStagger(query);
  // Повторний тап по активному табу — список нагору.
  const listRef = useRef<FlashListRef<ChecklistRow>>(null);
  useScrollToTop(listRef);
  // Додали, видалили, виконали, пересортували — рядки плавно з'їжджають на місця.
  useListLayoutAnimation(
    useMemo(() => filtered.map((row) => row.task.id), [filtered]),
    listRef,
  );
  const reduceMotion = useReducedMotion();

  async function refresh() {
    const result = await query.refetch();
    if (result.data) setDoneOnLoad(doneIds(result.data.tasks));
  }

  function openFilters() {
    setDraft(filters);
    setFiltersOpen(true);
  }

  function renderRow(
    { task, due, done: isDone }: ChecklistRow,
    index: number,
    withStagger: boolean,
  ) {
    const row = (
      <SwipeableRow
        testID={`checklist-swipe-${task.id}`}
        rowBackground={cabinet.background}
        actions={[
          {
            key: "edit",
            label: "Редагувати",
            icon: <EditIcon />,
            tone: "neutral",
            onPress: () => onEdit(task),
          },
          {
            key: "delete",
            label: "Видалити",
            icon: <TrashIcon color={cabinet.surface} />,
            tone: "danger",
            onPress: () => onDelete(task),
          },
        ]}
      >
        <TaskRow
          task={task}
          due={due}
          done={isDone}
          ownerName={ownerName}
          partnerName={partnerName}
          onToggle={onToggle}
          onMenu={onTaskMenu}
          testIDPrefix="checklist-task"
          soonDays={CHECKLIST_SOON_DAYS}
          spaced={false}
        />
      </SwipeableRow>
    );
    if (!withStagger || index >= stagger.max) return row;
    return (
      <Animated.View
        entering={enterDown(reduceMotion, duration.base, index * stagger.step)}
      >
        {row}
      </Animated.View>
    );
  }

  if (query.isPending) return <ScreenSkeleton label="Завантажуємо задачі…" />;

  if (query.isError) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe}>
        <ScreenGlow />
        <View style={styles.padded}>
          <PageHeader title="Завдання" />
          <EmptyState
            title="Проблеми на сервері"
            description={query.error.message}
            actions={
              <Button
                tone="ink"
                size="m"
                testID="checklist-retry"
                onPress={() => void query.refetch()}
              >
                Спробувати ще
              </Button>
            }
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!query.data) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={styles.safe}
        testID="screen-checklist"
      >
        <ScreenGlow />
        <View style={styles.padded}>
          <PageHeader title="Завдання" />
          <EmptyState
            variant="soft"
            description="Спочатку збережи дату весілля в огляді — тоді відкриється список задач."
            actions={
              <SoftLink
                label="До огляду"
                onPress={() => router.navigate("/")}
              />
            }
          />
        </View>
      </SafeAreaView>
    );
  }

  const filtersCount = activeFilterCount(filters);

  // Шапка (назва, кнопки, фільтри) закріплена над списком — гортаються лише завдання.
  const header = (
    <View style={styles.fixedHeader}>
      <PageHeader
        title="Завдання"
        actions={
          <>
            {showSmartPlanningButton ? (
              <SmartPlanningButton
                label="Розумне планування"
                testID="checklist-smart-planning"
                onPress={onSmartPlanning}
              />
            ) : null}
            <SearchButton
              label="Пошук завдань"
              testID="checklist-search"
              onPress={() => {
                setSearchQuery("");
                setSearchOpen(true);
              }}
            />
            <QuickAddButton
              label="Додати завдання"
              testID="checklist-add"
              onPress={onAdd}
            />
          </>
        }
      />
      <MobileFiltersBar
        onOpenFilters={openFilters}
        activeFilterCount={filtersCount}
        sortValue={sortMode}
        onSortChange={setSortMode}
        sortOptions={SORT_OPTIONS}
      />
    </View>
  );
  // Відступ під банером задає сам банер: закритий не лишає порожнього місця.
  const listHeader = inviteBanner ? <>{inviteBanner}</> : null;

  // Задач немає зовсім: якщо світиться банер розумного планування, він і є порожній стан.
  const empty =
    rows.length === 0 && smartBanner ? null : rows.length === 0 ? (
      <EmptyState
        variant="soft"
        testID="checklist-empty"
        description="Поки немає завдань. Додай перше або запусти розумне планування."
        actions={
          <>
            <Button
              tone="ink"
              size="m"
              testID="checklist-empty-add"
              onPress={onAdd}
            >
              Додати завдання
            </Button>
            <SoftLink label="Розумне планування" onPress={onSmartPlanning} />
          </>
        }
      />
    ) : (
      <EmptyState
        variant="soft"
        description="Немає задач у цьому фільтрі."
        actions={
          filtersCount > 0 ? (
            <SoftLink
              label="Скинути фільтри"
              onPress={() => setFilters(EMPTY_FILTERS)}
            />
          ) : null
        }
      />
    );

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-checklist">
      <ScreenGlow />
      {header}
      <FlashList
        ref={listRef}
        // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
        maintainVisibleContentPosition={{ disabled: true }}
        data={filtered}
        keyExtractor={(row) => row.task.id}
        renderItem={({ item, index }) =>
          renderRow(item, index, animateRows.current)
        }
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={smartBanner ? <>{smartBanner}</> : null}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void refresh()}
            tintColor={brand.wine}
            colors={[brand.wine]}
          />
        }
        testID="checklist-list"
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
        placeholder="Пошук завдань"
      >
        {searchTerm ? (
          results.length === 0 ? (
            <SearchEmpty query={searchQuery} itemsLabel="завдань" />
          ) : (
            <FlashList
              // Сортування/фільтри перемішують рядки: без цього FlashList «тримає позицію» і екран стрибає.
              maintainVisibleContentPosition={{ disabled: true }}
              data={results}
              keyExtractor={(row) => row.task.id}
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
          layout="chips"
          items={[
            { id: "all", label: "Всі", count: counts.status.all },
            { id: "open", label: "Не виконано", count: counts.status.open },
            { id: "done", label: "Виконано", count: counts.status.done },
          ]}
          active={draft.status}
          onChange={(id) =>
            setDraft((d) => ({
              ...d,
              status: id as ChecklistFilters["status"],
            }))
          }
        />
        <FilterGroup
          title="За терміном"
          layout="chips"
          items={[
            { id: "all", label: "Всі", count: counts.due.all },
            { id: "overdue", label: "Прострочені", count: counts.due.overdue },
            { id: "week", label: "Цього тижня", count: counts.due.week },
          ]}
          active={draft.due}
          onChange={(id) =>
            setDraft((d) => ({ ...d, due: id as ChecklistFilters["due"] }))
          }
        />
        <FilterGroup
          title="Категорія"
          layout="chips"
          items={TYPE_OPTIONS.map(({ id, label }) => ({
            id,
            label,
            count: counts.types[id],
          }))}
          active={draft.type}
          onChange={(id) =>
            setDraft((d) => ({ ...d, type: id as ChecklistFilters["type"] }))
          }
        />
      </FiltersSheet>
    </SafeAreaView>
  );
}

const EMPTY_SET: ReadonlySet<string> = new Set();

function RowGap() {
  return <View style={styles.rowGap} />;
}
const SOFT_LINK_PRESSED = 0.7;

/** .cabinet-empty-soft-link: сіре підкреслене посилання 13/600. */
function SoftLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={spacing.md}
      style={({ pressed }) => pressed && styles.softPressed}
      onPress={onPress}
    >
      <Text variant="labelS" color={cabinet.textMuted} style={styles.softLink}>
        {label}
      </Text>
    </Pressable>
  );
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
  fixedHeader: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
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
    height: TASK_ROW_GAP,
  },
  softLink: {
    textDecorationLine: "underline",
  },
  softPressed: {
    opacity: SOFT_LINK_PRESSED,
  },
});
