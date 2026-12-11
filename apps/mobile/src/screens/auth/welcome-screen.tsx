// Вітальний екран перед входом (тільки апка). Ідея з Placify: навколо заголовка повільно
// літають картки — фото пар і шматочки самої апки (відлік, завдання, гості, бюджет, сайт),
// а заголовок збирається по словах з іконками. Пояснює, що тут є, без каруселі слайдів.
// Показується лише тим, хто ще не входив на цьому телефоні (`welcome-store`).
// Reduce Motion: картки й слова просто проявляються, без руху.
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, type ReactNode } from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AuthBar } from "@/components/auth/auth-shell";
import { BrandLogo } from "@/icons/brand-logo";
import { CabinetNavIcon, type CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { brand, cabinet, families, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";

const HIT_SLOP = 12;
const HEADER_HEIGHT = 56; // як шапка AuthShell
const LOGO = { width: 130, height: 27 };
const CARD_RADIUS = 18;
const CARD_BORDER = 4; // біла рамка фото, як у полароїда
const CARD_SHADOW = "0px 10px 30px 0px rgba(0, 0, 0, 0.10)";
const CARD_ENTER_STEP = 90; // мс між появою карток
const WORDS_START = 700; // слова заголовка — після карток
const WORD_STEP = 380;
const FLOAT_SHIFT = 7; // px вгору-вниз
const FLOAT_TILT = 1.5; // градуси хитання
const HEADLINE = { fontFamily: families.sansSemiBoldItalic, fontSize: 28, lineHeight: 36 };

const photos = {
  couple: require("../../../assets/images/welcome/couple.jpg"),
  dress: require("../../../assets/images/welcome/dress.jpg"),
  kiss: require("../../../assets/images/welcome/kiss.jpg"),
  website: require("../../../assets/images/welcome/website.jpg"),
};

type Spot = {
  left?: DimensionValue;
  right?: DimensionValue;
  top: DimensionValue;
  width: number;
  rotate: number;
  /** Дальні картки менші й блідіші — глибина без розмиття. */
  far?: boolean;
};

const WORDS: { icon: CabinetNavIconName; text: string; color: string }[] = [
  { icon: "tasks", text: "завдання,", color: brand.wine },
  { icon: "guests", text: "гості,", color: brand.blaze },
  { icon: "budget", text: "бюджет", color: cabinet.statusYes },
  { icon: "website", text: "і сайт", color: cabinet.link },
];

const TOP_CARDS: { spot: Spot; content: () => ReactNode }[] = [
  { spot: { left: "-6%", top: "10%", width: 128, rotate: -8 }, content: () => <Photo source={photos.couple} height={150} /> },
  { spot: { right: "6%", top: "6%", width: 150, rotate: 6 }, content: () => <Countdown /> },
  { spot: { left: "34%", top: "44%", width: 104, rotate: 4, far: true }, content: () => <Photo source={photos.dress} height={130} /> },
  { spot: { right: "-2%", top: "54%", width: 170, rotate: -5 }, content: () => <TaskCard /> },
];

const BOTTOM_CARDS: { spot: Spot; content: () => ReactNode }[] = [
  { spot: { left: "4%", top: "2%", width: 168, rotate: -6 }, content: () => <GuestsCard /> },
  { spot: { right: "4%", top: "-2%", width: 150, rotate: 7 }, content: () => <Photo source={photos.website} height={104} /> },
  { spot: { left: "-10%", top: "52%", width: 132, rotate: -4, far: true }, content: () => <Photo source={photos.kiss} height={86} /> },
  { spot: { left: "36%", top: "48%", width: 160, rotate: 3 }, content: () => <BudgetCard /> },
];

export function WelcomeScreen() {
  const reduce = useReducedMotion();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]} testID="welcome-screen">
      <ScreenGlow />
      <View style={styles.header}>
        <BrandLogo width={LOGO.width} height={LOGO.height} />
      </View>

      <View style={styles.stage} pointerEvents="none">
        <View style={styles.zone}>
          {TOP_CARDS.map((card, i) => (
            <FloatingCard key={i} index={i} spot={card.spot} reduce={reduce}>
              {card.content()}
            </FloatingCard>
          ))}
        </View>

        <View
          style={styles.headline}
          accessible
          accessibilityRole="header"
          accessibilityLabel="Усе для весілля: завдання, гості, бюджет і сайт"
        >
          <Animated.View entering={wordEnter(reduce, 0)}>
            <Text style={HEADLINE} color={cabinet.textStrong}>
              Усе для весілля:
            </Text>
          </Animated.View>
          <View style={styles.words}>
            {WORDS.map((word, i) => (
              <Animated.View key={word.text} entering={wordEnter(reduce, i + 1)} style={styles.word}>
                <CabinetNavIcon name={word.icon} size={24} color={word.color} />
                <Text style={HEADLINE} color={word.color}>
                  {word.text}
                </Text>
              </Animated.View>
            ))}
          </View>
        </View>

        <View style={styles.zone}>
          {BOTTOM_CARDS.map((card, i) => (
            <FloatingCard key={i} index={TOP_CARDS.length + i} spot={card.spot} reduce={reduce}>
              {card.content()}
            </FloatingCard>
          ))}
        </View>
      </View>

      <AuthBar>
        <Button testID="welcome-start" tone="ink" fullWidth onPress={() => router.push("/register")}>
          Почати планування
        </Button>
        <View style={styles.login}>
          <Text color={cabinet.textMuted}>Вже є акаунт?</Text>
          <Pressable accessibilityRole="link" hitSlop={HIT_SLOP} testID="welcome-login" onPress={() => router.push("/login")}>
            <Text variant="link" color={cabinet.link}>
              Увійти
            </Text>
          </Pressable>
        </View>
      </AuthBar>
    </SafeAreaView>
  );
}

function wordEnter(reduce: boolean, i: number) {
  const delay = WORDS_START + i * WORD_STEP;
  if (reduce) return FadeIn.duration(240).delay(delay).reduceMotion(ReduceMotion.Never);
  return FadeInDown.duration(420).delay(delay).easing(Easing.bezier(0.05, 0.7, 0.1, 1));
}

/** Картка, що з'являється «пружинкою» і далі повільно плаває та хитається, кожна у своєму темпі. */
function FloatingCard({ index, spot, reduce, children }: { index: number; spot: Spot; reduce: boolean; children: ReactNode }) {
  const t = useSharedValue(0.5);
  const direction = index % 2 ? 1 : -1;
  const { rotate } = spot;

  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(
      index * 160,
      withRepeat(withTiming(1, { duration: 2600 + (index % 4) * 500, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [index, reduce, t]);

  const float = useAnimatedStyle(() => ({
    transform: [
      { translateY: (t.value - 0.5) * 2 * FLOAT_SHIFT * direction },
      { rotate: `${rotate + (t.value - 0.5) * 2 * FLOAT_TILT * direction}deg` },
    ],
  }));

  const entering = reduce
    ? FadeIn.duration(240).delay(index * CARD_ENTER_STEP).reduceMotion(ReduceMotion.Never)
    : ZoomIn.springify().damping(14).delay(index * CARD_ENTER_STEP);

  return (
    <Animated.View
      entering={entering}
      style={[styles.spot, { left: spot.left, right: spot.right, top: spot.top, width: spot.width }, spot.far && styles.far]}
    >
      <Animated.View style={[styles.card, float]}>{children}</Animated.View>
    </Animated.View>
  );
}

function Photo({ source, height }: { source: number; height: number }) {
  return <Image source={source} style={[styles.photo, { height }]} contentFit="cover" accessible={false} />;
}

function CardLabel({ children }: { children: string }) {
  return (
    <Text variant="caption" color={cabinet.textSubtle}>
      {children}
    </Text>
  );
}

function Countdown() {
  return (
    <View style={styles.uiCard}>
      <CardLabel>До весілля</CardLabel>
      <Text style={styles.bigNumber} color={cabinet.textStrong}>
        128 днів
      </Text>
    </View>
  );
}

function TaskCard() {
  return (
    <View style={[styles.uiCard, styles.row]}>
      <View style={styles.check}>
        <Text variant="chip" color={cabinet.textStrong}>
          ✓
        </Text>
      </View>
      <View style={styles.flex}>
        <Text variant="captionMedium" color={cabinet.textStrong} numberOfLines={1}>
          Фотограф
        </Text>
        <CardLabel>Заброньовано</CardLabel>
      </View>
    </View>
  );
}

function GuestsCard() {
  return (
    <View style={styles.uiCard}>
      <CardLabel>Гості</CardLabel>
      <View style={[styles.row, styles.avatars]}>
        {["О", "М", "А", "Д"].map((letter, i) => (
          <View key={letter} style={[styles.avatar, i > 0 && styles.avatarOverlap]}>
            <Text variant="avatar" color={cabinet.textStrong}>
              {letter}
            </Text>
          </View>
        ))}
      </View>
      <Text variant="captionMedium" color={cabinet.textStrong}>
        42 з 80 підтвердили
      </Text>
    </View>
  );
}

function BudgetCard() {
  return (
    <View style={styles.uiCard}>
      <CardLabel>Бюджет</CardLabel>
      <View style={styles.track}>
        <View style={styles.fill} />
      </View>
      <Text variant="captionMedium" color={cabinet.textStrong}>
        Сплачено 38%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    height: HEADER_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  stage: {
    flex: 1,
    overflow: "hidden",
  },
  zone: {
    flex: 1,
  },
  headline: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  words: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: spacing.md,
  },
  word: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  spot: {
    position: "absolute",
  },
  far: {
    opacity: 0.55,
    transform: [{ scale: 0.85 }],
  },
  card: {
    padding: CARD_BORDER,
    borderRadius: CARD_RADIUS,
    backgroundColor: cabinet.surface,
    boxShadow: CARD_SHADOW,
  },
  photo: {
    width: "100%",
    borderRadius: CARD_RADIUS - CARD_BORDER,
    backgroundColor: cabinet.fieldFill,
  },
  uiCard: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  bigNumber: {
    fontFamily: families.sansSemiBoldItalic,
    fontSize: 24,
    lineHeight: 30,
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  avatars: {
    gap: 0,
    marginVertical: spacing.xxs,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: cabinet.surface,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  track: {
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: cabinet.fieldFill,
    marginVertical: spacing.xs,
  },
  fill: {
    width: "38%",
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: brand.wine,
  },
  login: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    columnGap: spacing.xs,
  },
});
