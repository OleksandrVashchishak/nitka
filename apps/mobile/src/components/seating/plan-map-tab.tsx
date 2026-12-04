// Таб «Карта розсадки» (.seat-plan.is-tab-map вебу): «Показати імена», полотно на всю висоту,
// знизу — панель «Групи» з чипами, що вмикають і вимикають колір групи на карті.
// «Додати стіл» і редагування груп (олівець) — крок 2.15d.
import { useState } from "react";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChevronDownIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";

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
};

export function PlanMapTab({ showNames, onShowNamesChange, groupChips, hiddenGroups, onToggleGroup, ...canvas }: Props) {
  const insets = useSafeAreaInsets();
  const [groupsOpen, setGroupsOpen] = useState(true);

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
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

      {groupChips.length > 0 ? (
        <View style={[styles.panel, { paddingBottom: spacing.xl + insets.bottom }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: groupsOpen }}
            accessibilityLabel={groupsOpen ? "Згорнути групи" : "Розгорнути групи"}
            style={styles.panelHead}
            onPress={() => setGroupsOpen((v) => !v)}
          >
            <Text variant="seatPlanGroupsHead" style={styles.flex}>
              Групи
            </Text>
            <View style={!groupsOpen && styles.collapsed}>
              <ChevronDownIcon />
            </View>
          </Pressable>
          {groupsOpen ? (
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bar: {
    flexDirection: "row",
    justifyContent: "flex-end",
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
    borderColor: cabinet.seatPlanBorder,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surface,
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
