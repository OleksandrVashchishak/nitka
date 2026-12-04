// Таб «Столи» плану (.seat-plan-tables-mobile вебу): назва, зайнято/місць, значок форми.
// «Додати стіл» і картка столу по тапу — крок 2.15d.
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { tableListShape, type PlanTable } from "@/lib/seating-plan";
import { brand, cabinet, spacing } from "@/theme";
import { Text } from "@/ui/text";

const ROW_MIN = 67;
const ROUND = 18;
const LONG = { width: 39, height: 19 };

type Props = { tables: PlanTable[]; refreshing: boolean; onRefresh: () => void };

export function PlanTablesTab({ tables, refreshing, onRefresh }: Props) {
  return (
    <FlatList
      data={tables}
      keyExtractor={(table) => table.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={
        <Text variant="body" color={cabinet.seatMuted} style={styles.empty}>
          Столів ще немає.
        </Text>
      }
      renderItem={({ item }) => <TableRow table={item} />}
    />
  );
}

function TableRow({ table }: { table: PlanTable }) {
  const filled = table.seats.filter((s) => s.guestKey).length;
  const shape = tableListShape(table);
  return (
    <View
      style={styles.row}
      testID={`seat-plan-table-${table.id}`}
      accessible
      accessibilityLabel={`${table.label}: зайнято ${filled} з ${table.seats.length}`}
    >
      <Text variant="seatPlanTableName" numberOfLines={1} style={styles.name}>
        {table.label}
      </Text>
      <Text variant="seatPlanControl" color={cabinet.seatPlanCount} style={styles.count}>
        {filled}/{table.seats.length}
      </Text>
      {shape ? <View style={[styles.shape, shape === "round" ? styles.round : styles.long]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
    borderBottomWidth: 1,
    borderBottomColor: cabinet.seatPlanTableLine,
  },
  name: {
    flexShrink: 1,
  },
  count: {
    fontVariant: ["tabular-nums"],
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
