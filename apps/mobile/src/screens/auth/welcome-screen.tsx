// Вітальний екран перед входом (тільки апка). Спокійна заставка: лого з'являється посередині,
// трохи підʼїжджає вгору, під ним проявляється короткий текст про апку, а знизу виїжджає
// закріплений низ «Почати планування» / «Вже є акаунт? Увійти».
// Показується лише тим, хто ще не входив на цьому телефоні (`welcome-store`).
// Reduce Motion: без руху, лише проявлення.
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { AuthBar } from "@/components/auth/auth-shell";
import { BrandLogo } from "@/icons/brand-logo";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const HIT_SLOP = 12;
const LOGO = { width: 190, height: 39 }; // пропорції лого 130×27
const TEXT_GAP = spacing.x3;
const BAR_SHIFT = 120; // звідки виїжджає низ
const ease = Easing.bezier(0.2, 0, 0, 1);
const noReduce = { reduceMotion: ReduceMotion.Never } as const;

// Таймлайн, мс
const LOGO_IN = 600;
const LOGO_UP_AT = 900;
const LOGO_UP = 600;
const TEXT_AT = 1150;
const TEXT_IN = 600;
const BAR_AT = 1600;
const BAR_IN = 550;

export function WelcomeScreen() {
  const reduce = useReducedMotion();
  // Висота тексту: поки лого сам, він зсунутий на половину її вниз — тобто стоїть по центру.
  const [textHeight, setTextHeight] = useState(0);
  const logo = useSharedValue(0);
  const lift = useSharedValue(0);
  const text = useSharedValue(0);
  const bar = useSharedValue(0);
  // Reanimated рухає низ в обхід shadow tree: без нового рендеру межі кнопок у дереві доступності
  // лишаються в стартовій точці (за нижнім краєм), і TalkBack / Maestro їх не бачать (QA-BUGS №15).
  // Тож коли низ доїхав, рендеримо його вже без анімованого стилю.
  const [barSettled, setBarSettled] = useState(false);

  useEffect(() => {
    if (textHeight === 0) return;
    const timing = (ms: number) => withTiming(1, { duration: reduce ? 300 : ms, easing: ease, ...noReduce });
    logo.value = timing(LOGO_IN);
    lift.value = withDelay(LOGO_UP_AT, timing(LOGO_UP));
    text.value = withDelay(reduce ? 300 : TEXT_AT, timing(TEXT_IN));
    bar.value = withDelay(
      reduce ? 500 : BAR_AT,
      withTiming(1, { duration: reduce ? 300 : BAR_IN, easing: ease, ...noReduce }, (finished) => {
        if (finished) scheduleOnRN(setBarSettled, true);
      }),
    );
  }, [textHeight, reduce, logo, lift, text, bar]);

  const offset = (textHeight + TEXT_GAP) / 2;
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.value,
    transform: [
      { translateY: reduce ? 0 : offset * (1 - lift.value) },
      { scale: reduce ? 1 : 0.92 + 0.08 * logo.value },
    ],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: text.value,
    transform: [{ translateY: reduce ? 0 : 10 * (1 - text.value) }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    opacity: bar.value,
    transform: [{ translateY: reduce ? 0 : BAR_SHIFT * (1 - bar.value) }],
  }));

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="welcome-screen">
      <ScreenGlow />
      <View style={styles.center}>
        <Animated.View style={logoStyle} accessible accessibilityRole="header" accessibilityLabel="fata.studio">
          <BrandLogo width={LOGO.width} height={LOGO.height} />
        </Animated.View>
        <Animated.View
          style={[styles.text, textStyle]}
          onLayout={(event) => setTextHeight(event.nativeEvent.layout.height)}
        >
          <Text variant="bodyStrong" color={cabinet.textStrong} style={styles.centered}>
            Ваше весілля починається тут:
          </Text>
          <Text color={cabinet.textStrong} style={styles.centered}>
            список завдань, контроль бюджету, список гостей, підрядників, сайт-запрошення, розсадка, план дня та
            багато іншого.
          </Text>
        </Animated.View>
      </View>

      <Animated.View style={barSettled ? undefined : barStyle}>
        <AuthBar>
          <Button testID="welcome-start" tone="ink" fullWidth onPress={() => router.push("/register")}>
            Почати планування
          </Button>
          <View style={styles.login}>
            <Text color={cabinet.textMuted}>Вже є акаунт?</Text>
            <Pressable
              accessibilityRole="link"
              hitSlop={HIT_SLOP}
              testID="welcome-login"
              onPress={() => router.push("/login")}
            >
              <Text variant="link" color={cabinet.link}>
                Увійти
              </Text>
            </Pressable>
          </View>
        </AuthBar>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.x3,
  },
  text: {
    marginTop: TEXT_GAP,
    maxWidth: 320,
    gap: spacing.sm,
  },
  centered: {
    textAlign: "center",
  },
  login: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: spacing.xs,
  },
});
