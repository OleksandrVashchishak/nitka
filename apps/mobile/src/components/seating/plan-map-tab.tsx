// Таб «Карта розсадки» (.seat-plan.is-tab-map вебу): «Додати стіл» і «Показати імена»,
// полотно на всю висоту, знизу — панель «Групи» з олівцем («Редагувати групи») і чипами,
// що вмикають і вимикають колір групи на карті.
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChevronDownIcon } from "@/icons/list-icons";
import { PlanPencilIcon } from "@/icons/seating-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { AddTableButton } from "./add-table-button";
import { SeatingPlanCanvas, type PlanCanvasProps } from "./seating-plan-canvas";

const CHIP_HEIGHT = 28;
const CHIP_DOT = 16;
const CHIP_OFF_OPACITY = 0.6;
const DOT_RING = 1.5;
const PANEL_SHADOW_RADIUS = 12;
const PANEL_SHADOW_Y = -2;
const COLLAPSED_ROTATION = "180deg";

export type GroupChip = { id: string; label: string; color: string };

type Props = Omit<PlanCanvasProps, "showNames"> & {
  showNames: boolean;
  onShowNamesChange: (value: boolean) => void;
  groupChips: GroupChip[];
  hiddenGroups: Set<string>;
  onToggleGroup: (id: string) => void;
  onAddTable: () => void;
  onEditGroups: () => void;
};

export function PlanMapTab({
  showNames,
  onShowNamesChange,
  groupChips,
  hiddenGroups,
  onToggleGroup,
  onAddTable,
  onEditGroups,
  ...canvas
}: Props) {
  const insets = useSafeAreaInsets();
  const [groupsOpen, setGroupsOpen] = useState(true);

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        <AddTableButton testID="seat-plan-add-table" onPress={onAddTable} />
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: showNames }}
          testID="seat-plan-show-names"
          style={styles.toggle}
          onPress={() => onShowNamesChange(!showNames)}
        >
          <Switch
            value={showNames}
            onValueChange={onShowNamesChange}
            trackColor={{ false: cabinet.seatPlanSwitchOff, true: cabinet.seatPlanSwitchOn }}
            thumbColor={cabinet.surface}
            ios_backgroundColor={cabinet.seatPlanSwitchOff}
            importantForAccessibility="no"
          />
          <Text variant="seatPlanControl">Показати імена</Text>
        </Pressable>
      </View>

      <SeatingPlanCanvas {...canvas} showNames={showNames} />

      {/* Панель завжди: з неї відкривається «Редагувати групи», навіть коли груп ще немає. */}
      <View style={[styles.panel, { paddingBottom: spacing.xl + insets.bottom }]}>
        <View style={styles.panelHead}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: groupsOpen }}
            style={styles.flex}
            onPress={() => setGroupsOpen((v) => !v)}
          >
            <Text variant="seatPlanGroupsHead">Групи</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Редагувати групи"
            testID="seat-plan-edit-groups"
            hitSlop={spacing.md}
            onPress={onEditGroups}
          >
            <PlanPencilIcon />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: groupsOpen }}
            accessibilityLabel={groupsOpen ? "Згорнути групи" : "Розгорнути групи"}
            hitSlop={spacing.md}
            onPress={() => setGroupsOpen((v) => !v)}
          >
            <View style={!groupsOpen && styles.collapsed}>
              <ChevronDownIcon />
            </View>
          </Pressable>
        </View>
        {groupsOpen && groupChips.length > 0 ? (
          <View style={styles.chips}>
            {groupChips.map((chip) => {
              const off = hiddenGroups.has(chip.id);
              return (
                <Pressable
                  key={chip.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !off }}
                  accessibilityHint={off ? "Показати колір групи" : "Сховати колір групи"}
                  testID={`seat-plan-group-${chip.id}`}
                  style={[styles.chip, off && styles.chipOff]}
                  onPress={() => {
                    haptics.selection();
                    onToggleGroup(chip.id);
                  }}
                >
                  <View style={[styles.dot, off ? styles.dotOff : { backgroundColor: chip.color }]} />
                  <Text variant="seatPlanChip" color={off ? cabinet.seatMuted : brand.ink}>
                    {chip.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  panel: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    backgroundColor: cabinet.surface,
    shadowColor: cabinet.seatPlanPanelShadow,
    shadowOpacity: 1,
    shadowRadius: PANEL_SHADOW_RADIUS,
    shadowOffset: { width: 0, height: PANEL_SHADOW_Y },
    elevation: 4,
  },
  panelHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  collapsed: {
    transform: [{ rotate: COLLAPSED_ROTATION }],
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
    paddingLeft: spacing.sm,
    paddingRight: spacing.ml,
    borderWidth: 1,
    borderColor: cabinet.glassFieldBorder,
    borderRadius: radii.pill,
    backgroundColor: cabinet.glassField,
  },
  chipOff: {
    backgroundColor: "transparent",
    opacity: CHIP_OFF_OPACITY,
  },
  dot: {
    width: CHIP_DOT,
    height: CHIP_DOT,
    borderRadius: CHIP_DOT / 2,
  },
  dotOff: {
    borderWidth: DOT_RING,
    borderColor: cabinet.seatMuted,
  },
});
