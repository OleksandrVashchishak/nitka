// Таб «Столи» плану: світла компактна «Додати стіл», далі білі плашки без рамок — значок форми, назва,
// зайнято/місць, шеврон. Тап по рядку — картка столу.
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";

import { PlanChevronRightIcon } from "@/icons/seating-icons";
import { tableListShape, type PlanTable } from "@/lib/seating-plan";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

import { AddTableButton } from "./add-table-button";

const ROW_MIN = 60;
const ROUND = 14;
const LONG = { width: 24, height: 12 };
const SHAPE_BOX = 20;

type Props = {
  tables: PlanTable[];
  refreshing: boolean;
  onRefresh: () => void;
  onAddTable: () => void;
  onTablePress: (id: string) => void;
};

export function PlanTablesTab({ tables, refreshing, onRefresh, onAddTable, onTablePress }: Props) {
  return (
    <FlatList
      data={tables}
      keyExtractor={(table) => table.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View style={styles.add}>
          <AddTableButton quiet testID="seat-plan-tables-add" onPress={onAddTable} />
        </View>
      }
      ListEmptyComponent={
        <Text variant="body" color={cabinet.seatMuted} style={styles.empty}>
          Столів ще немає.
        </Text>
      }
      ItemSeparatorComponent={Gap}
      renderItem={({ item }) => <TableRow table={item} onPress={onTablePress} />}
    />
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

function TableRow({ table, onPress }: { table: PlanTable; onPress: (id: string) => void }) {
  const filled = table.seats.filter((s) => s.guestKey).length;
  const shape = tableListShape(table);
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={`seat-plan-table-${table.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${table.label}: зайнято ${filled} з ${table.seats.length}`}
      onPress={() => onPress(table.id)}
    >
      <View style={styles.shapeBox}>
        {shape ? <View style={[styles.shape, shape === "round" ? styles.round : styles.long]} /> : null}
      </View>
      <Text variant="seatPlanTableName" numberOfLines={1} style={styles.name}>
        {table.label}
      </Text>
      <Text variant="small" color={cabinet.seatPlanCount} style={styles.count}>
        {filled}/{table.seats.length}
      </Text>
      <View style={styles.chevron}>
        <PlanChevronRightIcon />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  add: {
    alignItems: "flex-start",
    marginBottom: spacing.lg,
  },
  pressed: {
    opacity: 0.6,
  },
  gap: {
    height: spacing.sm,
  },
  chevron: {
    marginLeft: "auto",
  },
  list: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.x3,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.ml,
    minHeight: ROW_MIN,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xxl,
    backgroundColor: cabinet.surface,
  },
  name: {
    flexShrink: 1,
  },
  count: {
    fontVariant: ["tabular-nums"],
  },
  shapeBox: {
    width: SHAPE_BOX,
    alignItems: "center",
  },
  shape: {
    borderWidth: 1,
    borderColor: brand.ink,
    backgroundColor: brand.lime,
  },
  round: {
    width: ROUND,
    height: ROUND,
    borderRadius: ROUND / 2,
  },
  long: LONG,
  empty: {
    marginVertical: spacing.x3,
    textAlign: "center",
  },
});
