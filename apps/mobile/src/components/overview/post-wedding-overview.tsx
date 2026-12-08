// Огляд після весілля. Еталон — apps/web/src/components/couple-post-wedding-overview.tsx
// і .cabinet-overview--post / .cabinet-post-* у styles/cabinet/cabinet.scss (max-width: 767px).
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { getBudget } from "@/lib/budget-api";
import { getDashboardInsights, getVendorPipeline, type Wedding } from "@/lib/dashboard-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";

import { formatMoneyUsd, guestPhrase, postWeddingHeadline, postWeddingStats, vendorPhrase } from "./overview";
import { overviewKeys } from "./query-keys";

const PHOTO_HEIGHT = 128; // .cabinet-post-photo на мобілці
const CARD_HEIGHT = 110;
const BUTTON_HEIGHT = 51;
const LIME_BUTTON_HEIGHT = 52; // Figma cta-download
const fallbackPhoto = require("../../../assets/images/post-wedding.jpg");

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

  return (
    <View style={styles.root} testID="overview-post">
      <Text variant="script" style={styles.headline} accessibilityRole="header">
        {postWeddingHeadline(partnerOneFirst, partnerTwoFirst)}
      </Text>

      <Image
        source={wedding.couplePhotoUrl ? { uri: wedding.couplePhotoUrl } : fallbackPhoto}
        style={styles.photo}
        contentFit="cover"
        accessibilityLabel="Весільне фото"
      />

      <View style={styles.stats}>
        <StatCard label="Гості" text={guestPhrase(stats.guests)} />
        <StatCard label="Підрядники" text={vendorPhrase(stats.vendors)} />
        <StatCard label="Бюджет" text={`${formatMoneyUsd(stats.spend)} - фінальний бюджет, давайте підрахуємо окупність`} />
      </View>

      <Text variant="bodyRelaxed" style={styles.thanks}>
        Дякуємо, що обрали fata.studio для планування вашого весілля. Бажаємо вам щастя та любові!
      </Text>

      <View style={styles.actions}>
        <PostButton tone="ink" testID="overview-feedback" onPress={() => router.push("/feedback")}>
          Залишити відгук
        </PostButton>
        <PostButton tone="lime" testID="overview-roi" onPress={() => router.navigate("/budget")}>
          Порахувати окупність
        </PostButton>
      </View>
    </View>
  );
}

function StatCard({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.card}>
      <Text variant="labelS" color={cabinet.textSubtle}>
        {label}
      </Text>
      <Text variant="cardValue" style={styles.cardText}>
        {text}
      </Text>
    </View>
  );
}

type PostButtonProps = { tone: "ink" | "lime"; onPress: () => void; children: string; testID?: string };

/** .cabinet-post-btn: капсула 51, ink — темна, lime — лаймова; press — масштаб і затемнення. */
function PostButton({ tone, onPress, children, testID }: PostButtonProps) {
  return (
    <Pressable
      feedback="scale"
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, tone === "ink" ? styles.ink : styles.lime]}
    >
      <Text variant="buttonPost" color={tone === "ink" ? brand.lime : brand.ink}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    marginTop: spacing.md,
    alignItems: "stretch",
  },
  headline: {
    marginBottom: spacing.x3,
    textAlign: "center",
  },
  photo: {
    width: "100%",
    height: PHOTO_HEIGHT,
    borderRadius: radii.lg,
  },
  stats: {
    marginTop: spacing.x3,
    gap: spacing.xl,
  },
  card: {
    minHeight: CARD_HEIGHT,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.postCardShadow,
  },
  cardText: {
    marginTop: spacing.md,
  },
  thanks: {
    marginTop: spacing.x3,
    textAlign: "center",
  },
  actions: {
    marginTop: spacing.x3,
    gap: spacing.x3,
  },
  button: {
    height: BUTTON_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.x5,
    borderRadius: radii.x4,
  },
  ink: {
    backgroundColor: brand.ink,
    boxShadow: cabinet.liftShadow,
  },
  lime: {
    height: LIME_BUTTON_HEIGHT,
    backgroundColor: brand.lime,
    boxShadow: cabinet.postLimeShadow,
  },
});
