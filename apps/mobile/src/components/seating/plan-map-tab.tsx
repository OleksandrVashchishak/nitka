// Таб «Карта розсадки»: світла «Додати стіл» і перемикач «Показати імена» (той самий Toggle,
// що всюди), полотно на всю висоту, знизу — панель «Групи» з кнопкою «Редагувати» і чипами,
// що вмикають і вимикають колір групи на карті. «Без групи» — окремий чип.
// Лупа відкриває пошук гостя: поле стає на місце рядка, тап по збігу показує гостя на карті.
// Під кнопками — «Розсаджено N з M»; «Хто без місця» відкриває список гостей з цим фільтром.
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChevronDownIcon } from "@/icons/list-icons";
import { PlanPencilIcon } from "@/icons/seating-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";
import { Toggle } from "@/ui/toggle";

import { AddTableButton } from "./add-table-button";
import { MapGuestSearch, MapSearchButton, type MapSearchProps } from "./map-guest-search";
import { SeatingPlanCanvas, type PlanCanvasProps } from "./seating-plan-canvas";

/** id чипа «Без групи» (гості без призначення). */
export const NO_GROUP_CHIP = "__none";

const CHIP_HEIGHT = 32;
const CHIP_DOT = 12;
const DOT_RING = 1.5;
/** Фон увімкненого чипа — колір групи з прозорістю ~14% (hex-альфа). */
const CHIP_TINT_ALPHA = "24";
const HEAD_ICON_BOX = 36;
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
  progress: { seated: number; total: number };
  onShowUnseated: () => void;
  search: MapSearchProps;
};

export function PlanMapTab({
  showNames,
  onShowNamesChange,
  groupChips,
  hiddenGroups,
  onToggleGroup,
  onAddTable,
  onEditGroups,
  progress,
  onShowUnseated,
  search,
  ...canvas
}: Props) {
  const insets = useSafeAreaInsets();
  // Згорнута за замовчуванням: карті потрібне місце, групи — за тапом.
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <View style={styles.root}>
      <View style={styles.bar}>
        {searchOpen ? (
          <MapGuestSearch {...search} onClose={() => setSearchOpen(false)} />
        ) : (
          <>
            <AddTableButton quiet testID="seat-plan-add-table" onPress={onAddTable} />
            <View style={styles.toggle}>
              <Text variant="seatPlanControl">Імена</Text>
              <Toggle label="Показати імена" value={showNames} onChange={onShowNamesChange} testID="seat-plan-show-names" />
              <MapSearchButton onPress={() => setSearchOpen(true)} />
            </View>
          </>
        )}
      </View>

      {progress.total > 0 ? (
        <View style={styles.progress} testID="seat-plan-progress">
          <Text variant="seatPlanControl" color={cabinet.seatMuted}>
            {progress.seated >= progress.total
              ? `Усіх розсаджено: ${progress.total}`
              : `Розсаджено ${progress.seated} з ${progress.total}`}
          </Text>
          {progress.seated < progress.total ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={spacing.md}
              testID="seat-plan-show-unseated"
              onPress={() => {
                haptics.selection();
                onShowUnseated();
              }}
            >
              <Text variant="seatPlanControl" color={brand.ink} style={styles.link}>
                Хто без місця
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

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
            hitSlop={spacing.sm}
            style={({ pressed }) => [styles.edit, pressed && styles.editPressed]}
            onPress={onEditGroups}
          >
            <PlanPencilIcon />
            <Text variant="seatPlanControl">Редагувати</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: groupsOpen }}
            accessibilityLabel={groupsOpen ? "Згорнути групи" : "Розгорнути групи"}
            hitSlop={spacing.sm}
            style={styles.collapse}
            onPress={() => setGroupsOpen((v) => !v)}
          >
            <View style={!groupsOpen && styles.collapsed}>
              <ChevronDownIcon />
            </View>
          </Pressable>
        </View>
        {groupsOpen && groupChips.length > 0 ? (
          <Text variant="seatPlanChip" color={cabinet.textMuted}>
            Натисніть на групу, щоб сховати або показати її колір на карті
          </Text>
        ) : null}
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
                  style={[
                    styles.chip,
                    off ? styles.chipOff : { backgroundColor: `${chip.color}${CHIP_TINT_ALPHA}`, borderColor: chip.color },
                  ]}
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
  // Над картою: список збігів пошуку лягає поверх полотна.
  bar: {
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  link: {
    textDecorationLine: "underline",
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.ml,
  },
  edit: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: HEAD_ICON_BOX,
    paddingHorizontal: spacing.ml,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: cabinet.divider,
  },
  editPressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  collapse: {
    alignItems: "center",
    justifyContent: "center",
    width: HEAD_ICON_BOX,
    height: HEAD_ICON_BOX,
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
    gap: spacing.lg,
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
    paddingRight: spacing.lg,
    paddingLeft: spacing.ml,
    borderWidth: 1,
    borderRadius: radii.pill,
  },
  chipOff: {
    borderStyle: "dashed",
    borderColor: cabinet.divider,
    backgroundColor: "transparent",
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
