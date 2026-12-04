// «Нам будуть потрібні такі підрядники» (модалка на весь екран у вебі) — шторка з прокруткою.
// Не fullHeight: там вміст не обмежений по висоті й список із 21 типу не гортається.
// Тип, для якого вже є підрядник, відмічений і заблокований.
import { StyleSheet, View } from "react-native";

import { PlanCheckMark } from "@/components/smart-planning/plan-check-mark";
import { haptics } from "@/lib/haptics";
import { VENDOR_MANAGER_CATEGORIES } from "@/lib/vendor-manager";
import { cabinet, spacing } from "@/theme";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { SheetActions, SheetHead } from "./sheet-parts";

const ROW_HEIGHT = 44;
const LOCKED_OPACITY = 0.6;
const TYPES = VENDOR_MANAGER_CATEGORIES.filter((c) => c.slug !== "other");

type VendorPlanSheetProps = {
  open: boolean;
  draft: readonly string[];
  locked: ReadonlySet<string>;
  saving: boolean;
  onToggle: (slug: string) => void;
  onSave: () => void;
  onClose: () => void;
};

export function VendorPlanSheet({ open, draft, locked, saving, onToggle, onSave, onClose }: VendorPlanSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      scrollable
      testID="vendor-plan"
      header={
        <SheetHead
          title="Нам будуть потрібні такі підрядники"
          subtitle="Оберіть всіх, кого плануєте мати на весіллі - це допоможе побачити цілісну картину. Пізніше ви зможете редагувати список."
          onClose={onClose}
        />
      }
      footer={<SheetActions saving={saving} testID="vendor-plan" onCancel={onClose} onSave={onSave} />}
    >
      <View style={styles.list}>
        {TYPES.map(({ slug, name }) => {
          const isLocked = locked.has(slug);
          const checked = isLocked || draft.includes(slug);
          return (
            <Pressable feedback="overlay"
              key={slug}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled: isLocked }}
              accessibilityHint={isLocked ? "Спочатку видали підрядника цього типу" : undefined}
              disabled={isLocked}
              testID={`vendor-plan-${slug}`}
              style={styles.row}
              onPress={() => {
                haptics.selection();
                onToggle(slug);
              }}
            >
              <View style={isLocked && styles.locked}>
                <PlanCheckMark checked={checked} />
              </View>
              <Text variant="planItem" color={isLocked ? cabinet.textMuted : cabinet.text} style={styles.name}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    minHeight: ROW_HEIGHT,
  },
  locked: {
    opacity: LOCKED_OPACITY,
  },
  name: {
    flex: 1,
  },
});
