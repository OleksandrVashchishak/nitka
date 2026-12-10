// «Сайт-запрошення» — крок 2.16a. Еталон: website-dashboard.tsx, website-summary.tsx на мобілці.
// Замість «Скопіювати лінк» — системне «Поділитися». Редактор — кроки 2.16b–d.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { SiteCover } from "@/components/website/site-cover";
import { useCustomDesign } from "@/components/website/use-custom-design";
import { clearTemplateTexts } from "@/components/website/editor";
import { formatEditDate, summaryTexts, summaryVariant } from "@/components/website/website";
import { LinkIcon } from "@/icons/website-icons";
import { getMyWedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { getMyWebsite, upsertMyWebsite, type WebsiteMineResponse, type WeddingWebsite } from "@/lib/website-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const emptyArt = require("../../../assets/images/empty-website.png");
const customArt = require("../../../assets/images/custom-design.jpg");

const ART = { width: 280, height: 202 };
const KEY = ["website"] as const;

async function loadWebsite() {
  const [mine, wedding] = await Promise.all([getMyWebsite(), getMyWedding().catch(() => null)]);
  return { mine, hasWedding: Boolean(wedding) };
}

export function WebsiteScreen() {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: loadWebsite });
  const [refreshing, setRefreshing] = useState(false);
  const customDesign = useCustomDesign(query.data?.mine.site?.id ?? "");

  function setSite(site: WeddingWebsite) {
    client.setQueryData<Awaited<ReturnType<typeof loadWebsite>>>(KEY, (prev) =>
      prev ? { ...prev, mine: { ...prev.mine, site } } : prev,
    );
    haptics.success();
  }

  const create = useMutation({
    mutationFn: (mine: WebsiteMineResponse) =>
      upsertMyWebsite({
        slug: mine.suggestedSlug || mine.site?.slug,
        templateId: mine.templates[0]?.id ?? "classic-white",
        published: false,
        content: clearTemplateTexts(mine.defaults, mine.defaults),
      }),
    onSuccess: (site) => {
      setSite(site);
      router.push("/website-edit");
    },
    onError: () => haptics.error(),
  });

  const publish = useMutation({
    mutationFn: (published: boolean) => upsertMyWebsite({ published }),
    onSuccess: (site) => {
      setSite(site);
      haptics.success(); // статус публікації видно на екрані
    },
    onError: () => haptics.error(),
  });

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  if (query.isPending) return <PageLoader label="Завантажуємо сайт…" />;

  const mine = query.data?.mine;
  const site = mine?.site ?? null;
  const variant = site ? summaryVariant(site) : null;
  const texts = site ? summaryTexts(site) : null;
  const url = site ? siteUrl(site.publicPath) : "";
  const openEditor = () => router.push("/website-edit");

  function body() {
    if (!query.data || !mine) {
      return (
        <EmptyState
          title="Проблеми на сервері"
          description={query.error?.message}
          actions={
            <Button tone="ink" size="m" testID="website-retry" onPress={() => void query.refetch()}>
              Спробувати ще
            </Button>
          }
        />
      );
    }
    if (!query.data.hasWedding) {
      return (
        <EmptyState
          title="Спочатку створи весілля"
          description="Імена й дата підтягнуться в сайт-запрошення автоматично."
          actions={
            <Button tone="ink" size="m" fullWidth onPress={() => router.dismissTo("/")}>
              До огляду
            </Button>
          }
        />
      );
    }
    if (!site || !texts || !variant) {
      return (
        <EmptyState
          testID="website-empty"
          fill
          style={styles.emptyCard}
          art={<Image source={emptyArt} style={ART} contentFit="contain" accessible={false} />}
          title="Створимо ваш сайт-запрошення?"
          description="Створи тут запрошення — живий сайт для твого свята."
          actions={
            <Button
              tone="ink"
              size="m"
              fullWidth
              loading={create.isPending}
              loadingText="Створюємо…"
              testID="website-create"
              onPress={() => create.mutate(mine)}
            >
              Створити сайт
            </Button>
          }
        />
      );
    }
    const published = variant === "published";
    return (
      <View style={styles.summary}>
        {/* Востаннє обрали кастомний — показуємо його фото, а не тему, яку не обирали. */}
        {customDesign.chosen ? (
          <Image
            source={customArt}
            style={styles.customCover}
            contentFit="cover"
            contentPosition="top"
            accessible={false}
            testID="website-custom-cover"
          />
        ) : (
          <SiteCover templateId={site.templateId} content={site.content} weddingDate={texts.weddingDate} />
        )}
        {customDesign.chosen && customDesign.requestedAt ? (
          <View style={styles.card} testID="website-custom-request">
            <View style={styles.eyebrow}>
              <Text variant="notifGroup" color={brand.blaze}>
                ІНДИВІДУАЛЬНИЙ ДИЗАЙН
              </Text>
            </View>
            <Text variant="cardTitle">{`Заявку надіслано ${formatEditDate(customDesign.requestedAt)}`}</Text>
            <Text variant="bodyMedium" color={cabinet.textSubtle}>
              Ми передзвонимо, щоб обговорити ваші ідеї та деталі. А поки можете наповнювати сайт текстами й фото.
            </Text>
          </View>
        ) : null}
        <View style={styles.card}>
          <View style={styles.head}>
            <Text variant="cardTitle" style={styles.flex}>
              {texts.names}
            </Text>
            <View style={[styles.badge, !published && styles.badgeOff]}>
              <Text variant="siteBadge" color={published ? brand.ink : cabinet.surface} testID="website-status">
                {published ? "ОПУБЛІКОВАНО" : "НЕ ОПУБЛІКОВАНО"}
              </Text>
            </View>
          </View>
          {variant === "draft" ? (
            <Text variant="bodyMedium" color={cabinet.black}>
              {`Останнє редагування: ${formatEditDate(site.updatedAt)}`}
            </Text>
          ) : (
            <>
              <Text variant="bodyMedium">{texts.description}</Text>
              <View style={styles.divider} />
              <Text variant="bodyMedium">{url.replace(/^https?:\/\//, "")}</Text>
            </>
          )}
          {published ? (
            <>
              <Button
                tone="ghost"
                size="s"
                fullWidth
                icon={<LinkIcon />}
                testID="website-share"
                onPress={() => void Share.share({ message: url })}
              >
                Поділитися
              </Button>
              <Pressable
                accessibilityRole="button"
                disabled={publish.isPending}
                testID="website-unpublish"
                style={styles.cancel}
                onPress={() => publish.mutate(false)}
              >
                <Text variant="buttonS" color={brand.blaze} style={styles.underline}>
                  Скасувати публікацію
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
    );
  }

  const hasSummary = Boolean(site && query.data?.hasWedding);

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="screen-website">
      <View style={styles.header}>
        <BackTitle title="Сайт-запрошення" />
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={brand.wine}
            colors={[brand.wine]}
          />
        }
      >
        {body()}
      </ScrollView>
      {hasSummary ? (
        <View style={styles.bar}>
          {variant === "draft" ? (
            <View style={styles.flex}>
              <Button tone="ink" size="m" fullWidth testID="website-edit" onPress={openEditor}>
                Продовжити створювати сайт
              </Button>
            </View>
          ) : (
            <>
              <View style={styles.flex}>
                <Button tone="ghost" size="m" fullWidth testID="website-edit" onPress={openEditor}>
                  {"Редагувати сайт"}
                </Button>
              </View>
              <View style={styles.flex}>
                {variant === "published" ? (
                  <Button tone="ink" size="m" fullWidth testID="website-open" onPress={() => void Linking.openURL(url)}>
                    {"Перейти на сайт"}
                  </Button>
                ) : (
                  <Button
                    tone="ink"
                    size="m"
                    fullWidth
                    loading={publish.isPending}
                    testID="website-publish"
                    onPress={() => publish.mutate(true)}
                  >
                    Опублікувати
                  </Button>
                )}
              </View>
            </>
          )}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  // Картка одразу під шапкою: без marginTop EmptyState, як і зведення сайту (24 pt від заголовка).
  emptyCard: {
    marginTop: 0,
  },
  customCover: {
    aspectRatio: 361 / 333, // як SiteCover
    borderRadius: radii.lg,
    backgroundColor: cabinet.photoBackground,
  },
  eyebrow: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.ml,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: cabinet.customDesignEyebrow,
  },
  summary: {
    gap: spacing.lg,
  },
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  flex: {
    flex: 1,
  },
  badge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg / 2,
    backgroundColor: brand.lime,
  },
  badgeOff: {
    backgroundColor: brand.lavender,
  },
  divider: {
    height: 1,
    backgroundColor: cabinet.black,
  },
  cancel: {
    alignSelf: "center",
    paddingVertical: spacing.lg,
  },
  underline: {
    textDecorationLine: "underline",
  },
  bar: {
    flexDirection: "row",
    gap: spacing.lg,
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: cabinet.lineNeutral,
  },
});
