// Спільні елементи списків кабінету (Гості, далі Завдання й Бюджет):
// кнопки шапки (cabinet-search.tsx → CabinetSearchButton, IconButton quick-add),
// мобільна панель «Фільтри + сортування» (cabinet-mobile-filters-bar.tsx),
// шторка фільтрів (cabinet-filters-sheet.tsx + cabinet-filter-group.tsx).
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { CloseIcon, FiltersIcon, QuickAddIcon, SearchIcon, SparklesIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Select, type SelectOption } from "@/ui/select";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const ROUND_BUTTON = 36; // .cabinet-search-button
const QUICK_ADD = 36; // Figma QuickAdd: 36×36
const CHIP_HEIGHT = 36;
const BADGE = 18;
const HIT_SLOP = 8;

export function SearchButton({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={styles.searchButton}
      onPress={onPress}
    >
      <SearchIcon />
    </Pressable>
  );
}

/** Круглa кнопка «Розумне планування» в шапці списку (лайм, як банер). */
export function SmartPlanningButton({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      style={[styles.searchButton, styles.smartButton]}
      onPress={onPress}
    >
      <SparklesIcon />
    </Pressable>
  );
}

export function QuickAddButton({ label, onPress, testID }: { label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} testID={testID} hitSlop={HIT_SLOP} onPress={onPress}>
      <QuickAddIcon size={QUICK_ADD} />
    </Pressable>
  );
}

type MobileFiltersBarProps<T extends string> = {
  onOpenFilters: () => void;
  activeFilterCount: number;
  sortValue: T;
  onSortChange: (value: T) => void;
  sortOptions: readonly SelectOption<T>[];
};

export function MobileFiltersBar<T extends string>({
  onOpenFilters,
  activeFilterCount,
  sortValue,
  onSortChange,
  sortOptions,
}: MobileFiltersBarProps<T>) {
  const active = activeFilterCount > 0;
  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        testID="filters-open"
        style={[styles.chip, active && styles.chipActive]}
        onPress={onOpenFilters}
      >
        <FiltersIcon />
        <Text variant="selectChip">Фільтри</Text>
        {active ? (
          <View style={styles.badge}>
            <Text variant="avatar" color={cabinet.surface}>
              {activeFilterCount}
            </Text>
          </View>
        ) : null}
      </Pressable>
      <Select
        label="Сортування"
        value={sortValue}
        options={sortOptions}
        onChange={onSortChange}
        testID="sort"
      />
    </View>
  );
}

export type FilterItem = { id: string; label: string; count: number | string };

export function FilterGroup({
  title,
  items,
  active,
  onChange,
  layout = "chips",
}: {
  title: string;
  items: readonly FilterItem[];
  active: string;
  onChange: (id: string) => void;
  /** `chips` (за замовчуванням, у всіх шторках фільтрів) — чипи, що переносяться; порожні приглушені. `list` — старий список рядками. */
  layout?: "list" | "chips";
}) {
  if (layout === "chips") {
    return (
      <View>
        <Text variant="groupTitle" color={cabinet.textMuted} style={styles.groupTitle}>
          {title.toUpperCase()}
        </Text>
        <View style={styles.chips}>
          {items.map((item) => {
            const selected = item.id === active;
            // Лічильник буває сумою («0 ₴»): порожній, якщо в ньому самі нулі.
            const empty = !selected && /^[^1-9]*$/.test(String(item.count));
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                testID={`filter-${item.id}`}
                style={[styles.filterChip, selected && styles.filterChipActive, empty && styles.filterChipEmpty]}
                onPress={() => {
                  haptics.selection();
                  onChange(item.id);
                }}
              >
                <Text variant="selectChip">{item.label}</Text>
                <Text variant="selectChip" color={cabinet.textMuted}>
                  {item.count}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }
  return (
    <View>
      <Text variant="groupTitle" color={cabinet.textMuted} style={styles.groupTitle}>
        {title.toUpperCase()}
      </Text>
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            testID={`filter-${item.id}`}
            style={[styles.filterItem, selected && styles.filterItemActive]}
            onPress={() => {
              haptics.selection();
              onChange(item.id);
            }}
          >
            <Text variant="bodyMedium">{item.label}</Text>
            <Text variant="bodyMedium" color={cabinet.textMuted}>
              {item.count}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type FiltersSheetProps = {
  open: boolean;
  onClose: () => void;
  onApply: () => void;
  onReset: () => void;
  children: ReactNode;
};

export function FiltersSheet({ open, onClose, onApply, onReset, children }: FiltersSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      scrollable
      testID="filters-sheet"
      header={
        <View style={styles.sheetHead}>
          <Text variant="heading" accessibilityRole="header">
            Фільтри
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити" hitSlop={HIT_SLOP} onPress={onClose}>
            <CloseIcon />
          </Pressable>
        </View>
      }
      footer={
        <View style={styles.sheetFoot}>
          <Button tone="black" size="m" fullWidth testID="filters-apply" onPress={onApply}>
            Застосувати
          </Button>
          <Pressable accessibilityRole="button" testID="filters-reset" hitSlop={HIT_SLOP} onPress={onReset}>
            <Text variant="captionMedium" color={cabinet.textMuted}>
              Скинути фільтри
            </Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.sheetBody}>{children}</View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  searchButton: {
    width: ROUND_BUTTON,
    height: ROUND_BUTTON,
    borderRadius: ROUND_BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cabinet.searchButton,
  },
  smartButton: {
    backgroundColor: brand.lime,
  },
  bar: {
    flexDirection: "row",
    gap: spacing.xl,
    marginTop: spacing.xl,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: CHIP_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.md,
    backgroundColor: cabinet.glassField,
  },
  chipActive: {
    borderColor: cabinet.text,
    backgroundColor: brand.lime,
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
  groupTitle: {
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  filterItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.lx,
    paddingHorizontal: spacing.lg,
  },
  filterItemActive: {
    backgroundColor: brand.lime,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: CHIP_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderRadius: radii.pill,
    backgroundColor: cabinet.fieldFill,
  },
  filterChipActive: {
    backgroundColor: brand.lime,
  },
  filterChipEmpty: {
    opacity: 0.45,
  },
  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: cabinet.lineNeutral,
  },
  sheetBody: {
    gap: spacing.x4,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.x3,
  },
  sheetFoot: {
    alignItems: "center",
    gap: spacing.lx,
  },
});
