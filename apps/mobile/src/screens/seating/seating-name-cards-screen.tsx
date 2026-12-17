// «Іменні картки» — екран стека над «Розсадкою», у стилі апки (шапка як у розсадці, рожеве сяйво).
// Зверху — велике прев’ю лицьової частини картки з іменем справжнього гостя (‹ › — гортати гостей),
// «Аркуш A4» — шторка з першим аркушем для друку. Нижче — сітка дизайнів 3×2 (обраний — темна рамка
// з галочкою), внизу — темна «Зберегти PDF». Картки — WebView з розміткою і стилями вебу
// (@/lib/name-cards-page), PDF — expo-print.
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { BackTitle } from "@/components/cabinet/page-header";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { printFontsHead } from "@/components/seating/print-fonts";
import { sharePdf } from "@/components/seating/seating-print";
import { SheetHead } from "@/components/vendors/sheet-parts";
import { useCoupleNames, weddingQueryKey } from "@/hooks/use-couple-names";
import { CheckIcon } from "@/icons/list-icons";
import { NameCardsBackIcon } from "@/icons/seating-icons";
import { getMyWedding } from "@/lib/dashboard-api";
import { getGuestList } from "@/lib/guests-api";
import { haptics } from "@/lib/haptics";
import {
  NAME_CARD_DEMO_DATE,
  NAME_CARD_DEMO_DATE_LONG,
  NAME_CARD_DEMO_NAMES,
  NAME_CARD_DESIGNS,
  NAME_CARDS_PER_PAGE,
  chunkNames,
  extraPagesLabel,
  formatNameCardDate,
  formatNameCardDateLong,
  type NameCardDesignId,
} from "@/lib/name-cards";
import type { NameCardDates } from "@/lib/name-cards-html";
import {
  A4_LANDSCAPE,
  NAME_CARD_THUMB,
  NAME_CARDS_FONTS_URL,
  nameCardFrontPage,
  nameCardPreviewPage,
  nameCardPrintPage,
  nameCardsGlyphs,
} from "@/lib/name-cards-page";
import { useTransitionDone } from "@/hooks/use-transition-done";
import { coupleGuests, flattenPlanGuests } from "@/lib/seating-plan";
import { siteUrl } from "@/lib/site-url";
import { toast } from "@/lib/toast";
import { knownWeddingDate } from "@/lib/wedding-date";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";
import { Pressable } from "@/ui/pressable";
import { ScreenGlow } from "@/ui/screen-glow";
import { Sheet } from "@/ui/sheet";
import { Text } from "@/ui/text";
import { useContentWidth } from "@/ui/content-column";

const THUMB_COLUMNS = 3;
const GRID_GAP = 8;
const TILE_PAD = 6;
const TILE_RADIUS = 10;
const ACTIVE_BORDER = 2;
const CHECK = 18;
const PREVIEW_PAD = 14;
const PREVIEW_RADIUS = 14;
const CARD_RADIUS = 6;
const PILL_HEIGHT = 32;
const HIT_SLOP = 12;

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
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title="Іменні картки" />
      </View>
      {guests.data ? <NameCardsEditor names={names} weddingDate={weddingDate} /> : <PageLoader label="Завантажуємо гостей…" />}
    </SafeAreaView>
  );
}

function NameCardsEditor({ names, weddingDate }: { names: string[]; weddingDate: string | null }) {
  const insets = useSafeAreaInsets();
  const screenW = useContentWidth();
  const [designId, setDesignId] = useState<NameCardDesignId>("botanical");
  const [guestIndex, setGuestIndex] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasRealGuests = names.length > 0;

  const previewNames = hasRealGuests ? names : NAME_CARD_DEMO_NAMES;
  const pages = useMemo(() => chunkNames(previewNames), [previewNames]);
  const cardDates: NameCardDates = {
    short: formatNameCardDate(weddingDate) || (hasRealGuests ? "" : NAME_CARD_DEMO_DATE),
    long: formatNameCardDateLong(weddingDate) || (hasRealGuests ? "" : NAME_CARD_DEMO_DATE_LONG),
  };
  // Плитки — з датою-прикладом, якщо дати ще немає (як мініатюри у вебі).
  const tileDates: NameCardDates = {
    short: formatNameCardDate(weddingDate) || NAME_CARD_DEMO_DATE,
    long: formatNameCardDateLong(weddingDate) || NAME_CARD_DEMO_DATE_LONG,
  };

  const contentW = screenW - spacing.xl * 2;
  const previewW = contentW - PREVIEW_PAD * 2;
  const tileW = (contentW - GRID_GAP * (THUMB_COLUMNS - 1)) / THUMB_COLUMNS - (TILE_PAD + 1) * 2;
  const shownIndex = Math.min(guestIndex, previewNames.length - 1);
  const shownName = previewNames[shownIndex] ?? "";
  // Плитки — з першим гостем: не перемальовуються, коли гортаєш прев’ю.
  const tileName = previewNames[0] ?? "";
  const tileKey = `${tileName}|${tileDates.short}|${tileDates.long}|${Math.round(tileW)}`;
  const tilePages = useMemo(
    () =>
      Object.fromEntries(
        NAME_CARD_DESIGNS.map(({ id }) => [id, nameCardFrontPage(tileName, id, tileDates, tileW)]),
      ) as Record<NameCardDesignId, string>,
    // tileKey збирає все, від чого залежать плитки.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tileKey],
  );
  const previewHtml = nameCardFrontPage(shownName, designId, cardDates, previewW);
  const sheetHtml = sheetOpen
    ? nameCardPreviewPage(pages[0] ?? [], designId, cardDates, extraPagesLabel(Math.max(0, pages.length - 1)))
    : null;

  function stepGuest(delta: number) {
    haptics.selection();
    setGuestIndex((i) => (i + delta + previewNames.length) % previewNames.length);
  }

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
      <ScrollView contentContainerStyle={styles.content} testID="name-cards-list">
        <Text variant="small" color={cabinet.textMuted} style={styles.lead}>
          {hasRealGuests
            ? `${cardsLabel(names.length)} · ${NAME_CARDS_PER_PAGE} на аркуші A4`
            : "Приклад картки — додайте гостей, щоб зберегти PDF"}
        </Text>

        <View style={styles.preview}>
          <CardFront html={previewHtml} width={previewW} testID="name-cards-preview-card" />
          <View style={styles.previewBar}>
            <View style={styles.guestNav}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Попередній гість"
                hitSlop={HIT_SLOP}
                disabled={previewNames.length < 2}
                testID="name-cards-prev"
                onPress={() => stepGuest(-1)}
              >
                <NameCardsBackIcon />
              </Pressable>
              <Text variant="small" color={cabinet.textMuted} style={styles.counter}>
                {`${shownIndex + 1} з ${previewNames.length}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Наступний гість"
                hitSlop={HIT_SLOP}
                disabled={previewNames.length < 2}
                testID="name-cards-next"
                style={styles.flip}
                onPress={() => stepGuest(1)}
              >
                <NameCardsBackIcon />
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              testID="name-cards-sheet"
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              onPress={() => {
                haptics.selection();
                setSheetOpen(true);
              }}
            >
              <Text variant="small" color={brand.ink}>
                Аркуш A4
              </Text>
            </Pressable>
          </View>
        </View>

        <Text variant="small" color={cabinet.textMuted} style={styles.section}>
          Дизайн
        </Text>
        <View style={styles.grid}>
          {NAME_CARD_DESIGNS.map((option) => {
            const active = option.id === designId;
            return (
              <Pressable
                key={option.id}
                feedback="scale"
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.name}
                testID={`name-cards-design-${option.id}`}
                style={[styles.tile, { width: tileW + (TILE_PAD + 1) * 2 }, active && styles.tileActive]}
                onPress={() => {
                  if (!active) haptics.selection();
                  setDesignId(option.id);
                }}
              >
                <CardFront html={tilePages[option.id]} width={tileW} />
                <Text variant="caption" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.tileName}>
                  {option.name}
                </Text>
                {active ? (
                  <View style={styles.check} pointerEvents="none">
                    <CheckIcon size={12} color={cabinet.surface} />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: spacing.lg + insets.bottom }]}>
        <Button tone="dark" size="l" fullWidth loading={saving} testID="name-cards-pdf" onPress={savePdf}>
          Зберегти PDF
        </Button>
      </View>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        fullHeight
        testID="name-cards-a4"
        header={<SheetHead title="Аркуш A4" onClose={() => setSheetOpen(false)} />}
      >
        {sheetHtml ? (
          <WebView
            testID="name-cards-preview"
            originWhitelist={["*"]}
            source={{ html: sheetHtml, baseUrl: siteUrl() }}
            style={styles.sheetWeb}
            bounces={false}
          />
        ) : null}
      </Sheet>
    </View>
  );
}

/** Лицьова частина картки: мініатюра вписана в ширину, видно лише її нижню половину. */
function CardFront({ html, width, testID }: { html: string; width: number; testID?: string }) {
  // Мініатюри — WebView: стартують після переходу, щоб екран доїжджав плавно.
  const ready = useTransitionDone();
  const zoom = width / NAME_CARD_THUMB.width;
  const fullH = NAME_CARD_THUMB.height * zoom;
  return (
    <View style={[styles.front, { width, height: fullH / 2 }]} pointerEvents="none" testID={testID}>
      {ready ? (
        <WebView
          originWhitelist={["*"]}
          source={{ html, baseUrl: siteUrl() }}
          scrollEnabled={false}
          style={[styles.frontWeb, { width, height: fullH, top: -fullH / 2 }]}
        />
      ) : null}
    </View>
  );
}

/** «46 карток», «1 картка», «3 картки». */
function cardsLabel(n: number) {
  const abs = n % 100;
  const last = n % 10;
  if (abs > 10 && abs < 20) return `${n} карток`;
  if (last === 1) return `${n} картка`;
  if (last >= 2 && last <= 4) return `${n} картки`;
  return `${n} карток`;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
  },
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.x3,
  },
  lead: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  preview: {
    padding: PREVIEW_PAD,
    borderRadius: PREVIEW_RADIUS,
    backgroundColor: cabinet.seatPlanPreview,
  },
  front: {
    overflow: "hidden",
    borderRadius: CARD_RADIUS,
    backgroundColor: cabinet.surface,
  },
  frontWeb: {
    position: "absolute",
    left: 0,
    backgroundColor: cabinet.surface,
  },
  previewBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  guestNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  counter: {
    fontVariant: ["tabular-nums"],
  },
  flip: {
    transform: [{ scaleX: -1 }],
  },
  pill: {
    height: PILL_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: cabinet.divider,
    backgroundColor: cabinet.surface,
  },
  pillPressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  section: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GRID_GAP,
  },
  tile: {
    padding: TILE_PAD,
    borderRadius: TILE_RADIUS,
    borderWidth: 1,
    borderColor: cabinet.divider,
    backgroundColor: cabinet.surface,
  },
  // Рамка товща на 1px — відступ менший на 1px, щоб плитка не стрибала.
  tileActive: {
    padding: TILE_PAD - 1,
    borderWidth: ACTIVE_BORDER,
    borderColor: brand.ink,
  },
  tileName: {
    marginTop: spacing.xs,
    textAlign: "center",
  },
  check: {
    position: "absolute",
    top: -CHECK / 3,
    right: -CHECK / 3,
    width: CHECK,
    height: CHECK,
    borderRadius: CHECK / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.ink,
  },
  sheetWeb: {
    flex: 1,
  },
  footer: {
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
});
