// «Дизайн іменних карток» (name-cards-design.tsx вебу, ≤767px) — екран стека над «Розсадкою».
// Список дизайнів з мініатюрами, «Обраний», «Подивитись» — прев’ю листа A4; внизу «Зберегти PDF».
// Мініатюри й прев’ю — WebView з розміткою і стилями вебу (@/lib/name-cards-page), PDF — expo-print.
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { guestsQueryKey } from "@/components/guests/query-keys";
import { printFontsHead } from "@/components/seating/print-fonts";
import { sharePdf } from "@/components/seating/seating-print";
import { useCoupleNames, weddingQueryKey } from "@/hooks/use-couple-names";
import { BrandLogo } from "@/icons/brand-logo";
import { NameCardsBackIcon, NameCardsViewChevronIcon } from "@/icons/seating-icons";
import { getMyWedding } from "@/lib/dashboard-api";
import { getGuestList } from "@/lib/guests-api";
import { haptics } from "@/lib/haptics";
import {
  NAME_CARD_DEMO_DATE,
  NAME_CARD_DEMO_DATE_LONG,
  NAME_CARD_DEMO_NAMES,
  NAME_CARD_DESIGNS,
  chunkNames,
  extraPagesLabel,
  formatNameCardDate,
  formatNameCardDateLong,
  type NameCardDesignId,
} from "@/lib/name-cards";
import type { NameCardDates } from "@/lib/name-cards-html";
import {
  A4_LANDSCAPE,
  NAME_CARDS_FONTS_URL,
  nameCardPreviewPage,
  nameCardPrintPage,
  nameCardThumbPage,
  nameCardsGlyphs,
} from "@/lib/name-cards-page";
import { coupleGuests, flattenPlanGuests } from "@/lib/seating-plan";
import { siteUrl } from "@/lib/site-url";
import { toast } from "@/lib/toast";
import { knownWeddingDate } from "@/lib/wedding-date";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HEADER_HEIGHT = 56;
const BACK_SIZE = 32;
const BACK_RADIUS = 8;
const LOGO = { width: 115, height: 24 };
const THUMB_HEIGHT = 474; // .name-cards-editor__thumb на мобілці
const THUMB_RADIUS = 6;
const CARD_RADIUS = 9;
const CARD_PAD = 11;
const BADGE_MIN_W = 72;
const BADGE_HEIGHT = 20;
const VIEW_MARGIN_H = 17;
const ACTIVE_BORDER = 2;
const HIT_SLOP = 12;

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/seating");
}

export function SeatingNameCardsScreen() {
  const guests = useQuery({ queryKey: guestsQueryKey, queryFn: getGuestList });
  const wedding = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
  const { ownerName, partnerName } = useCoupleNames();
  // Імена — як flat у плані (seating-plan.tsx вебу): пара + гості з дітьми.
  const names = useMemo(
    () => (guests.data ? [...coupleGuests(ownerName, partnerName), ...flattenPlanGuests(guests.data.guests)].map((g) => g.name) : []),
    [guests.data, ownerName, partnerName],
  );
  const weddingDate = wedding.data ? (knownWeddingDate(wedding.data)?.slice(0, 10) ?? null) : null;

  return (
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-seating-name-cards">
      {guests.data ? <NameCardsEditor names={names} weddingDate={weddingDate} /> : <PageLoader label="Завантажуємо гостей…" />}
    </SafeAreaView>
  );
}

function NameCardsEditor({ names, weddingDate }: { names: string[]; weddingDate: string | null }) {
  const insets = useSafeAreaInsets();
  const [designId, setDesignId] = useState<NameCardDesignId>("simple");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasRealGuests = names.length > 0;

  const previewNames = hasRealGuests ? names : NAME_CARD_DEMO_NAMES;
  const pages = useMemo(() => chunkNames(previewNames), [previewNames]);
  const cardDates: NameCardDates = {
    short: formatNameCardDate(weddingDate) || (hasRealGuests ? "" : NAME_CARD_DEMO_DATE),
    long: formatNameCardDateLong(weddingDate) || (hasRealGuests ? "" : NAME_CARD_DEMO_DATE_LONG),
  };
  // Мініатюри завжди з прикладом картки (як у макеті), не з реальним гостем.
  const thumbShort = formatNameCardDate(weddingDate) || NAME_CARD_DEMO_DATE;
  const thumbLong = formatNameCardDateLong(weddingDate) || NAME_CARD_DEMO_DATE_LONG;
  const thumbPages = useMemo(
    () =>
      Object.fromEntries(
        NAME_CARD_DESIGNS.map(({ id }) => [id, nameCardThumbPage(NAME_CARD_DEMO_NAMES[0] ?? "", id, { short: thumbShort, long: thumbLong })]),
      ) as Record<NameCardDesignId, string>,
    [thumbShort, thumbLong],
  );
  const previewHtml = previewOpen
    ? nameCardPreviewPage(pages[0] ?? [], designId, cardDates, extraPagesLabel(Math.max(0, pages.length - 1)))
    : null;

  async function savePdf() {
    if (!hasRealGuests) {
      toast.info("Додайте гостей, щоб зберегти PDF");
      return;
    }
    if (saving) return;
    haptics.selection();
    setSaving(true);
    try {
      const fontsHead = await printFontsHead(NAME_CARDS_FONTS_URL, nameCardsGlyphs(names, cardDates));
      await sharePdf(nameCardPrintPage(names, designId, cardDates, fontsHead), A4_LANDSCAPE, "name-cards", "Іменні картки (PDF)");
    } catch (error) {
      haptics.error();
      toast.error(error instanceof Error ? error.message : "Не вдалося зберегти PDF");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable feedback="none"
          accessibilityRole="button"
          accessibilityLabel={previewOpen ? "Назад до дизайнів" : "Назад"}
          hitSlop={HIT_SLOP}
          testID="name-cards-back"
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          onPress={() => (previewOpen ? setPreviewOpen(false) : leave())}
        >
          <NameCardsBackIcon />
        </Pressable>
        <BrandLogo width={LOGO.width} height={LOGO.height} />
      </View>

      {previewHtml ? (
        <WebView
          testID="name-cards-preview"
          originWhitelist={["*"]}
          source={{ html: previewHtml, baseUrl: siteUrl() }}
          style={styles.preview}
          bounces={false}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.aside} testID="name-cards-list">
          <Text variant="nameCardsTitle" accessibilityRole="header">
            Оберіть дизайн
          </Text>
          <Text variant="nameCardsLead" color={cabinet.nameCardsLead} style={styles.lead}>
            Оберіть вигляд вашої посадкової карти.
          </Text>
          <View style={styles.list}>
            {NAME_CARD_DESIGNS.map((option) => {
              const active = option.id === designId;
              return (
                <View key={option.id} style={[styles.card, active && styles.cardActive]}>
                  <Pressable feedback="scale"
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={option.name}
                    testID={`name-cards-design-${option.id}`}
                    style={[styles.cardMain, active && styles.cardMainActive]}
                    onPress={() => {
                      if (!active) haptics.selection();
                      setDesignId(option.id);
                    }}
                  >
                    <View style={styles.thumb} pointerEvents="none">
                      <WebView
                        originWhitelist={["*"]}
                        source={{ html: thumbPages[option.id], baseUrl: siteUrl() }}
                        scrollEnabled={false}
                        style={styles.thumbWeb}
                      />
                    </View>
                    <View style={styles.cardHead}>
                      <Text variant="nameCardsName" color={cabinet.nameCardsName} style={styles.flexShrink}>
                        {option.name}
                      </Text>
                      {active ? (
                        <View style={styles.badge}>
                          <Text variant="nameCardsBadge" color={cabinet.surface} style={styles.upper}>
                            Обраний
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                  <Pressable feedback="none"
                    accessibilityRole="button"
                    testID={`name-cards-view-${option.id}`}
                    style={({ pressed }) => [styles.view, pressed && styles.viewPressed]}
                    onPress={() => {
                      setDesignId(option.id);
                      setPreviewOpen(true);
                    }}
                  >
                    <Text variant="nameCardsView" color={cabinet.nameCardsName}>
                      Подивитись
                    </Text>
                    <NameCardsViewChevronIcon />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      <View style={[styles.footer, { paddingBottom: spacing.lg + insets.bottom }]}>
        <Button tone="blaze" size="l" fullWidth loading={saving} testID="name-cards-pdf" onPress={savePdf}>
          Зберегти PDF
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  root: {
    flex: 1,
  },
  flexShrink: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    height: HEADER_HEIGHT,
    paddingHorizontal: spacing.xl,
  },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BACK_RADIUS,
    backgroundColor: cabinet.nameCardsBack,
  },
  preview: {
    flex: 1,
  },
  aside: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x3,
  },
  lead: {
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
  },
  list: {
    gap: spacing.lx,
  },
  card: {
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    borderColor: cabinet.nameCardsCardLine,
    backgroundColor: cabinet.nameCardsCard,
    overflow: "hidden",
  },
  cardActive: {
    borderWidth: ACTIVE_BORDER,
    borderColor: brand.blaze,
  },
  cardMain: {
    paddingTop: CARD_PAD,
    paddingHorizontal: CARD_PAD,
  },
  // Рамка товща на 1px — відступ менший на 1px, щоб мініатюра не стрибала.
  cardMainActive: {
    paddingTop: CARD_PAD - 1,
    paddingHorizontal: CARD_PAD - 1,
  },
  thumb: {
    height: THUMB_HEIGHT,
    borderRadius: THUMB_RADIUS,
    overflow: "hidden",
    backgroundColor: cabinet.surface,
  },
  thumbWeb: {
    flex: 1,
    backgroundColor: cabinet.surface,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.lg + spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  badge: {
    minWidth: BADGE_MIN_W,
    height: BADGE_HEIGHT,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: brand.blaze,
  },
  upper: {
    textTransform: "uppercase",
  },
  view: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.lx,
    marginBottom: spacing.xl,
    marginHorizontal: VIEW_MARGIN_H,
  },
  viewPressed: {
    opacity: 0.6,
  },
  footer: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.x3,
    backgroundColor: cabinet.surface,
  },
});
