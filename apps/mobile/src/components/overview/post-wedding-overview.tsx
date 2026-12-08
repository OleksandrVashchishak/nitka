// Огляд після весілля: велике фото з привітанням, підсумки одним рядком, «Що далі» й відгук про fata.studio.
// Основа — apps/web/src/components/couple-post-wedding-overview.tsx, верх і цифри перероблені для мобілки.
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { PlanChevronRightIcon } from "@/icons/seating-icons";
import { getBudget } from "@/lib/budget-api";
import { getDashboardInsights, getVendorPipeline, type Wedding } from "@/lib/dashboard-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

import { formatMoneyUsd, postWeddingHeadline, postWeddingStats } from "./overview";
import { guestsCaption, postWeddingMeta, vendorsCaption } from "./post-wedding";
import { overviewKeys } from "./query-keys";

const PHOTO_RATIO = 4 / 5;
const SHADE_OPACITY = 0.62; // затемнення низу фото під білим текстом
const BUTTON_HEIGHT = 51;
const fallbackPhoto = require("../../../assets/images/post-wedding.jpg");

const NEXT_STEPS: { title: string; hint: string; href: Href; testID: string }[] = [
  { title: "Подякувати гостям", hint: "Усі, хто був поруч, в одному списку", href: "/guests", testID: "overview-post-guests" },
  { title: "Відгук підрядникам", hint: "Порадьте тих, хто зробив ваш день", href: "/my-vendors", testID: "overview-post-vendors" },
  { title: "Підсумки бюджету", hint: "Скільки витратили й на що", href: "/budget", testID: "overview-post-budget" },
];

type Props = {
  wedding: Wedding;
  partnerOneFirst: string;
  partnerTwoFirst: string;
};

export function PostWeddingOverview({ wedding, partnerOneFirst, partnerTwoFirst }: Props) {
  // Як Promise.all у вебі: підрядники й бюджет необов'язкові, без них — запасні значення.
  const insights = useQuery({ queryKey: overviewKeys.insights, queryFn: getDashboardInsights });
  const pipeline = useQuery({ queryKey: overviewKeys.pipeline, queryFn: () => getVendorPipeline().catch(() => null) });
  const budget = useQuery({ queryKey: overviewKeys.budget, queryFn: () => getBudget().catch(() => null) });

  const stats = postWeddingStats({
    wedding,
    insights: insights.data,
    pipeline: pipeline.data,
    budgetItems: budget.data?.items,
  });

  const meta = postWeddingMeta(wedding);

  return (
    <View style={styles.root} testID="overview-post">
      <View style={styles.hero}>
        <Image
          source={wedding.couplePhotoUrl ? { uri: wedding.couplePhotoUrl } : fallbackPhoto}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessibilityLabel="Весільне фото"
        />
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none" pointerEvents="none">
          <Defs>
            <LinearGradient id="post-shade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.35" stopColor={brand.ink} stopOpacity={0} />
              <Stop offset="1" stopColor={brand.ink} stopOpacity={SHADE_OPACITY} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#post-shade)" />
        </Svg>
        <View style={styles.heroText}>
          <Text variant="script" color={cabinet.surface} style={styles.center} accessibilityRole="header">
            {postWeddingHeadline(partnerOneFirst, partnerTwoFirst)}
          </Text>
          {meta ? (
            <Text variant="labelS" color={cabinet.surface} style={[styles.center, styles.meta]}>
              {meta}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.stats} testID="overview-post-stats">
        <Stat value={String(stats.guests)} caption={guestsCaption(stats.guests)} />
        <View style={styles.statDivider} />
        <Stat value={String(stats.vendors)} caption={vendorsCaption(stats.vendors)} />
        <View style={styles.statDivider} />
        <Stat value={formatMoneyUsd(stats.spend)} caption="бюджет" />
      </View>

      <Text variant="heading" style={styles.nextTitle}>
        Що далі
      </Text>
      <View style={styles.nextCard}>
        {NEXT_STEPS.map((step, index) => (
          <Pressable
            key={step.testID}
            testID={step.testID}
            accessibilityRole="button"
            onPress={() => router.navigate(step.href)}
            style={[styles.nextRow, index > 0 && styles.nextRowBorder]}
          >
            <View style={styles.flex}>
              <Text variant="bodyStrong">{step.title}</Text>
              <Text variant="caption" color={cabinet.textSubtle} style={styles.nextHint}>
                {step.hint}
              </Text>
            </View>
            <PlanChevronRightIcon />
          </Pressable>
        ))}
      </View>

      <Text variant="bodyRelaxed" color={cabinet.textSubtle} style={[styles.center, styles.thanks]}>
        Дякуємо, що обрали fata.studio для планування вашого весілля. Бажаємо вам щастя та любові!
      </Text>
      <PostButton testID="overview-feedback" onPress={() => router.push("/feedback")}>
        Залишити відгук
      </PostButton>
    </View>
  );
}

function Stat({ value, caption }: { value: string; caption: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="postStat" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text variant="labelS" color={cabinet.textSubtle}>
        {caption}
      </Text>
    </View>
  );
}

type PostButtonProps = { onPress: () => void; children: string; testID?: string };

/** .cabinet-post-btn: темна капсула 51; press — масштаб і затемнення. */
function PostButton({ onPress, children, testID }: PostButtonProps) {
  return (
    <Pressable
      feedback="scale"
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.button}
    >
      <Text variant="buttonPost" color={brand.lime}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    marginTop: spacing.xl,
  },
  center: {
    textAlign: "center",
  },
  flex: {
    flex: 1,
  },
  hero: {
    width: "100%",
    aspectRatio: PHOTO_RATIO,
    borderRadius: radii.xl,
    overflow: "hidden",
    justifyContent: "flex-end",
    backgroundColor: cabinet.surfaceMuted,
  },
  heroText: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.x3,
  },
  meta: {
    marginTop: spacing.md,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.xl,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.postCardShadow,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: "stretch",
    backgroundColor: cabinet.divider,
  },
  nextTitle: {
    marginTop: spacing.x5,
    marginBottom: spacing.lg,
  },
  nextCard: {
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.postCardShadow,
  },
  nextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingVertical: spacing.lx,
    paddingHorizontal: spacing.xl,
  },
  nextRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: cabinet.divider,
  },
  nextHint: {
    marginTop: spacing.xxs,
  },
  thanks: {
    marginTop: spacing.x5,
    marginBottom: spacing.xl,
  },
  button: {
    height: BUTTON_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.x5,
    borderRadius: radii.x4,
    backgroundColor: brand.ink,
    boxShadow: cabinet.liftShadow,
  },
});
