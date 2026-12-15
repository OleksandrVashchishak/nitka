// Скелетон екрана замість крутилки на весь екран: силуети майбутнього вмісту, щоб дані
// лягали на ті самі місця без стрибка. Одна тиха пульсація прозорості на весь блок
// (одне анімоване значення на екран, UI-потік). З Reduce Motion — без пульсації.
// З'являється із затримкою: швидке завантаження не блимає скелетоном.
import { useEffect } from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { cabinet, radii, spacing } from "@/theme";
import { duration, easing } from "@/theme/motion";
import { ScreenGlow } from "@/ui/screen-glow";

const PULSE_MS = 900; // половина циклу «світліше → темніше»
const PULSE_MIN = 0.55;
const SHOW_DELAY = 150; // швидше за це дані встигають — скелетон не показуємо

const LIST_ROWS = 6;
const CARDS = 3;

type SkeletonVariant = "list" | "cards" | "rows";

type ScreenSkeletonProps = {
  /** list — заголовок, фільтри, картка підсумків і рядки; cards — картки; rows — лише рядки (під наявною шапкою) */
  variant?: SkeletonVariant;
  /** Для скрінрідера, як підпис PageLoader */
  label?: string;
  /** Без власного SafeAreaView і сяйва — коли екран уже має свою оболонку */
  bare?: boolean;
  testID?: string;
};

export function ScreenSkeleton({ variant = "list", label = "Завантаження…", bare = false, testID = "page-loader" }: ScreenSkeletonProps) {
  const content = (
    <Pulse label={label} testID={testID}>
      {variant === "list" ? <ListShape /> : variant === "cards" ? <CardsShape /> : <RowsShape />}
    </Pulse>
  );
  if (bare) return content;
  return (
    <SafeAreaView edges={["top"]} style={styles.safe}>
      <ScreenGlow />
      {content}
    </SafeAreaView>
  );
}

function Pulse({ label, testID, children }: { label: string; testID: string; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    pulse.set(withRepeat(withTiming(PULSE_MIN, { duration: PULSE_MS, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [pulse, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  // Поява і пульсація — на різних View: обидві анімують opacity, і на одному вигляді пульсація
  // перебиває FadeIn (Reanimated попереджає, банер LogBox ламав флоу — QA-BUGS №16).
  return (
    <Animated.View
      entering={FadeIn.duration(duration.slow).easing(easing.enter).delay(SHOW_DELAY).reduceMotion(ReduceMotion.Never)}
      style={styles.fill}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      testID={testID}
    >
      <Animated.View style={[styles.root, pulseStyle]}>{children}</Animated.View>
    </Animated.View>
  );
}

function Block({ width = "100%", height, radius = radii.lg }: { width?: DimensionValue; height: number; radius?: number }) {
  return <View style={[styles.block, { width, height, borderRadius: radius }]} />;
}

function ListShape() {
  return (
    <>
      <Block width="45%" height={28} radius={radii.md} />
      <View style={styles.chips}>
        <Block width={88} height={36} radius={radii.pill} />
        <Block width={72} height={36} radius={radii.pill} />
        <Block width={96} height={36} radius={radii.pill} />
      </View>
      <Block height={112} radius={radii.x3} />
      <View style={styles.rows}>
        {Array.from({ length: LIST_ROWS }, (_, i) => (
          <Block key={i} height={64} radius={radii.xxl} />
        ))}
      </View>
    </>
  );
}

function RowsShape() {
  return (
    <View style={styles.rows}>
      {Array.from({ length: LIST_ROWS }, (_, i) => (
        <Block key={i} height={56} radius={radii.xxl} />
      ))}
    </View>
  );
}

function CardsShape() {
  return (
    <>
      <Block width="55%" height={28} radius={radii.md} />
      <Block height={160} radius={radii.x3} />
      {Array.from({ length: CARDS }, (_, i) => (
        <Block key={i} height={120} radius={radii.x3} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cabinet.background },
  fill: { flex: 1 },
  root: { flex: 1, gap: spacing.xl, paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
  block: { backgroundColor: cabinet.notifSkeleton },
  chips: { flexDirection: "row", gap: spacing.md },
  rows: { gap: spacing.md },
});
