// Пошук гостя на карті: скляне поле на місці рядка «Додати стіл / Показати імена» і список
// збігів поверх карти. Тап по гостю з місцем — карта наближається до нього й підсвічує місце.
import { useMemo, useState } from "react";
import { Keyboard, ScrollView, StyleSheet, TextInput, View } from "react-native";

import { CloseIcon, SearchIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { matchesSearch, normalizeSearchText } from "@/lib/list-search";
import type { PlanFlatGuest, PlanTable, SeatAt } from "@/lib/seating-plan";
import { brand, cabinet, families, fontScale, radii, spacing, typography } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

const FIELD_HEIGHT = 36;
const MAX_RESULTS = 6;
const HIT_HEIGHT = 44;
const INPUT_LIFT = 3;
const RESULTS_SHADOW_RADIUS = 16;

export type MapSearchProps = {
  guests: PlanFlatGuest[];
  seatOf: Map<string, SeatAt>;
  tables: PlanTable[];
  onPick: (guestKey: string) => void;
};

type Hit = { key: string; name: string; table: string | null };

/** Кнопка-лупа в рядку над картою. */
export function MapSearchButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Знайти гостя на карті"
      testID="seat-plan-map-search-open"
      hitSlop={spacing.sm}
      style={styles.iconButton}
      onPress={onPress}
    >
      <SearchIcon color={brand.ink} />
    </Pressable>
  );
}

export function MapGuestSearch({ guests, seatOf, tables, onPick, onClose }: MapSearchProps & { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const hits = useMemo<Hit[]>(() => {
    const q = normalizeSearchText(query);
    if (!q) return [];
    const labelOf = new Map(tables.map((t) => [t.id, t.label]));
    return guests
      .filter((g) => matchesSearch(g.name, q))
      .slice(0, MAX_RESULTS)
      .map((g) => {
        const seat = seatOf.get(g.key);
        return { key: g.key, name: g.name, table: seat ? (labelOf.get(seat.tableId) ?? null) : null };
      });
  }, [query, guests, seatOf, tables]);

  function close() {
    Keyboard.dismiss();
    onClose();
  }

  function pick(hit: Hit) {
    if (!hit.table) return;
    haptics.selection();
    Keyboard.dismiss();
    onPick(hit.key);
    onClose();
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={styles.field}>
          <SearchIcon color={brand.ink} />
          <TextInput
            autoFocus
            maxFontSizeMultiplier={fontScale.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Знайти гостя на карті"
            placeholderTextColor={cabinet.seatMuted}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
            style={styles.input}
            testID="seat-plan-map-search"
            onSubmitEditing={() => {
              const first = hits.find((h) => h.table);
              if (first) pick(first);
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Закрити пошук"
          testID="seat-plan-map-search-close"
          hitSlop={spacing.sm}
          style={styles.iconButton}
          onPress={close}
        >
          <CloseIcon size={14} color={brand.ink} />
        </Pressable>
      </View>

      {query.trim() ? (
        <View style={styles.results} testID="seat-plan-map-search-results">
          {hits.length === 0 ? (
            <Text variant="seatPlanControl" color={cabinet.seatMuted} style={styles.empty}>
              Нікого не знайдено
            </Text>
          ) : (
            <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
              {hits.map((hit) => (
                <Pressable
                  key={hit.key}
                  feedback="overlay"
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !hit.table }}
                  accessibilityHint={hit.table ? "Показати на карті" : undefined}
                  disabled={!hit.table}
                  testID={`seat-plan-map-search-hit-${hit.key}`}
                  style={styles.hit}
                  onPress={() => pick(hit)}
                >
                  <Text variant="seatPlanControl" numberOfLines={1} style={styles.hitName}>
                    {hit.name}
                  </Text>
                  <Text variant="seatPlanChip" color={hit.table ? cabinet.seatPlanCount : cabinet.seatMuted}>
                    {hit.table ?? "без місця"}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  field: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    height: FIELD_HEIGHT,
    paddingHorizontal: spacing.lx,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.pill,
    backgroundColor: cabinet.glassField,
  },
  // Montserrat на iOS сідає нижче центру — трохи піднімаємо текст до лупи.
  input: {
    flex: 1,
    height: FIELD_HEIGHT,
    padding: 0,
    paddingBottom: INPUT_LIFT,
    color: brand.ink,
    fontFamily: families.sansMedium,
    fontSize: typography.seatPlanControl.fontSize,
  },
  iconButton: {
    alignItems: "center",
    justifyContent: "center",
    width: FIELD_HEIGHT,
    height: FIELD_HEIGHT,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.pill,
    backgroundColor: cabinet.glassField,
  },
  // Список поверх карти: біла картка з м’якою тінню, без рамки.
  results: {
    position: "absolute",
    top: FIELD_HEIGHT + spacing.sm,
    left: 0,
    right: 0,
    maxHeight: MAX_RESULTS * HIT_HEIGHT,
    paddingVertical: spacing.xs,
    borderRadius: radii.xxl,
    backgroundColor: cabinet.surface,
    shadowColor: brand.ink,
    shadowOpacity: 0.12,
    shadowRadius: RESULTS_SHADOW_RADIUS,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  hit: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: HIT_HEIGHT,
    paddingHorizontal: spacing.lg,
  },
  hitName: {
    flex: 1,
  },
  empty: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
});
