// Огляд після весілля: привітання, ілюстрація з нареченими, підсумки одним рядком і відгук про fata.studio.
// Основа — apps/web/src/components/couple-post-wedding-overview.tsx, верх і цифри перероблені для мобілки.
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { getBudget } from "@/lib/budget-api";
import { getDashboardInsights, getVendorPipeline, type Wedding } from "@/lib/dashboard-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

import { formatMoneyUsd, postWeddingHeadline, postWeddingStats } from "./overview";
import { guestsCaption, postWeddingMeta, vendorsCaption } from "./post-wedding";
import { overviewKeys } from "./query-keys";

const BUTTON_HEIGHT = 51;
// Ручна ілюстрація (Figma AI, вузол 2012:14309): наречені цокаються на дивані серед подарунків
const coupleArt = require("../../../assets/images/post-wedding-sketch.jpg");
const ART_RATIO = 4 / 3;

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
      <Text variant="postHeadline" style={styles.center} accessibilityRole="header">
        {postWeddingHeadline(partnerOneFirst, partnerTwoFirst)}
      </Text>
      {meta ? (
        <Text variant="labelS" color={cabinet.textSubtle} style={[styles.center, styles.meta]}>
          {meta}
        </Text>
      ) : null}

      <Image
        source={coupleArt}
        style={styles.art}
        contentFit="contain"
        accessibilityLabel="Наречені цокаються келихами на дивані серед подарунків"
      />

      <View style={styles.stats} testID="overview-post-stats">
        <Stat value={String(stats.guests)} caption={guestsCaption(stats.guests)} />
        <View style={styles.statDivider} />
        <Stat value={String(stats.vendors)} caption={vendorsCaption(stats.vendors)} />
        <View style={styles.statDivider} />
        <Stat value={formatMoneyUsd(stats.spend)} caption="бюджет" />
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
  meta: {
    marginTop: spacing.md,
  },
  art: {
    width: "100%",
    aspectRatio: ART_RATIO,
    marginTop: spacing.xl,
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
