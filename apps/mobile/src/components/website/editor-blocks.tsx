// Акордеон і перемикачі кроку «Наповнення» (.we-blocks).
import type { ReactNode } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { ChevronDownIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

type ToggleProps = { label: string; value: boolean; onChange: (value: boolean) => void; testID?: string };

function Toggle({ label, value, onChange, testID }: ToggleProps) {
  return (
    <Switch
      accessibilityLabel={label}
      testID={testID}
      value={value}
      trackColor={{ true: cabinet.editorToggleOn, false: cabinet.planStepIdle }}
      thumbColor={cabinet.surface}
      onValueChange={(next) => {
        haptics.selection();
        onChange(next);
      }}
    />
  );
}

type BlockProps = {
  id: string;
  label: string;
  open?: boolean;
  onToggleOpen?: () => void;
  enabled?: boolean;
  onEnabledChange?: (value: boolean) => void;
  children?: ReactNode;
};

export function Block({ id, label, open, onToggleOpen, enabled, onEnabledChange, children }: BlockProps) {
  return (
    <View style={styles.block}>
      <View style={[styles.head, styles.row]}>
        {onEnabledChange ? (
          <Toggle label={label} value={Boolean(enabled)} onChange={onEnabledChange} testID={`website-toggle-${id}`} />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          disabled={!onToggleOpen}
          testID={`website-block-${id}`}
          style={styles.title}
          onPress={onToggleOpen}
        >
          <Text variant="bodyStrong" style={styles.flex}>
            {label}
          </Text>
          {onToggleOpen ? (
            <View style={open && styles.chevronOpen}>
              <ChevronDownIcon />
            </View>
          ) : null}
        </Pressable>
      </View>
      {open && children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

type NestedProps = ToggleProps & { children: ReactNode };

export function NestedItem({ label, value, onChange, testID, children }: NestedProps) {
  return (
    <View style={styles.nested}>
      <View style={styles.head}>
        <Toggle label={label} value={value} onChange={onChange} testID={testID} />
        <Text variant="label" style={styles.flex}>
          {label}
        </Text>
      </View>
      {value ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radii.lg, borderWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.surface },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  title: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.lg, minHeight: 32 },
  flex: { flex: 1 },
  row: { minHeight: 48, paddingHorizontal: spacing.xl },
  body: { gap: spacing.xl, padding: spacing.xl, borderTopWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.editorInset },
  nested: { gap: spacing.lg, padding: spacing.xl, borderRadius: radii.lg, borderWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.surface },
});
