// Акордеон і перемикачі кроку «Наповнення» (.we-blocks).
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { ChevronDownIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

type ToggleProps = { label: string; value: boolean; onChange: (value: boolean) => void; testID?: string };

// Порт website-editor-toggle.tsx (трек 36×20, кружечок r7). Системний Switch на iOS 26
// більший і малювався не по центру рядка — свій має сталий розмір.
const TRACK_W = 36;
const TRACK_H = 20;
const KNOB = 14;
const KNOB_INSET = (TRACK_H - KNOB) / 2;
const KNOB_TRAVEL = TRACK_W - KNOB - KNOB_INSET * 2;
const HIT_SLOP = 12; // 20 + 2×12 = 44

function Toggle({ label, value, onChange, testID }: ToggleProps) {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.set(withTiming(value ? 1 : 0, { duration: duration.fast, easing: easing.standard }));
  }, [value, progress]);

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: KNOB_TRAVEL * progress.get() }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      testID={testID}
      hitSlop={HIT_SLOP}
      style={[styles.track, value && styles.trackOn]}
      onPress={() => {
        haptics.selection();
        onChange(!value);
      }}
    >
      <Animated.View style={[styles.knob, knobStyle]} />
    </Pressable>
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
  track: { width: TRACK_W, height: TRACK_H, borderRadius: TRACK_H / 2, backgroundColor: cabinet.planStepIdle },
  trackOn: { backgroundColor: cabinet.editorToggleOn },
  knob: {
    position: "absolute",
    top: KNOB_INSET,
    left: KNOB_INSET,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: cabinet.surface,
  },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  title: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.lg, minHeight: 32 },
  flex: { flex: 1 },
  row: { minHeight: 48, paddingHorizontal: spacing.xl },
  body: { gap: spacing.xl, padding: spacing.xl, borderTopWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.editorInset },
  nested: { gap: spacing.lg, padding: spacing.xl, borderRadius: radii.lg, borderWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.surface },
});
