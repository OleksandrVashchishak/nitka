// Акордеон і перемикачі кроку «Наповнення» (.we-blocks).
import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";
import { Toggle } from "@/ui/toggle";

type BlockProps = {
  id: string;
  label: string;
  open?: boolean;
  onToggleOpen?: () => void;
  enabled?: boolean;
  onEnabledChange?: (value: boolean) => void;
  children?: ReactNode;
};

// Блок — біла картка на сірому полі: назва ліворуч, перемикач праворуч (як у налаштуваннях iPhone).
// Розгортається натисканням на назву; вимкнений блок блідий і не розгортається.
export function Block({ id, label, open, onToggleOpen, enabled, onEnabledChange, children }: BlockProps) {
  const off = onEnabledChange !== undefined && !enabled;
  const expandable = Boolean(onToggleOpen && children) && !off;
  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: expandable ? open : undefined, disabled: !expandable }}
          disabled={!expandable}
          testID={`website-block-${id}`}
          style={styles.title}
          onPress={onToggleOpen}
        >
          <Text variant="bodyStrong" color={off ? cabinet.textSubtle : cabinet.text}>
            {label}
          </Text>
        </Pressable>
        {onEnabledChange ? (
          <Toggle label={label} value={Boolean(enabled)} onChange={onEnabledChange} testID={`website-toggle-${id}`} />
        ) : null}
      </View>
      {open && expandable ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

type NestedProps = Omit<ComponentProps<typeof Toggle>, "disabled"> & { children: ReactNode };

/** Підпункт усередині блоку: без власної картки, відділений тонкою лінією. */
export function NestedItem({ label, value, onChange, testID, children }: NestedProps) {
  return (
    <View style={styles.nested}>
      <View style={styles.nestedHead}>
        <Text variant="label" color={value ? cabinet.text : cabinet.textSubtle} style={styles.flex}>
          {label}
        </Text>
        <Toggle label={label} value={value} onChange={onChange} testID={testID} />
      </View>
      {value ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radii.lg, backgroundColor: cabinet.surface },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingRight: spacing.xl },
  title: { flex: 1, justifyContent: "center", minHeight: 56, paddingLeft: spacing.xl },
  flex: { flex: 1 },
  body: { gap: spacing.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
  nestedHead: { flexDirection: "row", alignItems: "center", gap: spacing.lg, minHeight: 24 },
  nested: { gap: spacing.lg, paddingTop: spacing.xl, borderTopWidth: 1, borderColor: cabinet.editorLine },
});
