// Акордеон і перемикачі кроку «Наповнення» (.we-blocks).
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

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

type NestedProps = ToggleProps & { children: ReactNode };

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
  head: { flexDirection: "row", alignItems: "center", gap: spacing.lg, paddingRight: spacing.xl },
  title: { flex: 1, justifyContent: "center", minHeight: 56, paddingLeft: spacing.xl },
  flex: { flex: 1 },
  body: { gap: spacing.xl, paddingHorizontal: spacing.xl, paddingBottom: spacing.xl },
  nestedHead: { flexDirection: "row", alignItems: "center", gap: spacing.lg, minHeight: 24 },
  nested: { gap: spacing.lg, paddingTop: spacing.xl, borderTopWidth: 1, borderColor: cabinet.editorLine },
});
