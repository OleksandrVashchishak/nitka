// Огляд до весілля. Логіка — apps/web/src/components/couple-overview.tsx, вигляд — Figma
// mobile-dashboard (стани: стартовий, активний, дуже активний). Порядок: привітання, банер
// запрошення / готовність, витрати / підрядники / гості, задачі, далі фото натхнення і план дня,
// а коли є гості — картка гостей, план дня і фото в кінці.
import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState } from "react";
import { Share, StyleSheet, View } from "react-native";

import { getBudget } from "@/lib/budget-api";
import { createPartnerInvite, getDashboardInsights, getVendorPipeline, type Wedding } from "@/lib/dashboard-api";
import { fetchDayPlan, sortDayPlanEvents } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { uaNameInstrumental } from "@/lib/ua-name-case";
import { CabinetNavIcon, type CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { DayPlanEmptyIcon } from "@/icons/overview-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { CardLink } from "./card-link";
import { InspirationCarousel } from "./inspiration-carousel";
import {
  dayPlanSummary,
  daysLabel,
  formatMoneyUsdUk,
  guestSummary,
  overviewSpend,
  readiness,
  showPartnerInvite,
  showReadiness,
  unplannedMomentsLabel,
  vendorPlanProgress,
} from "./overview";
import { PartnerInviteBanner } from "./partner-invite-banner";
import { overviewKeys } from "./query-keys";
import { isTasksFirstState } from "./overview-tasks";
import { ReadinessCard } from "./readiness-card";
import { TasksPanel } from "./tasks-panel";
import { useOverviewFlag } from "./use-overview-flag";
import { WeddingDateCard } from "./wedding-date-card";

// Figma mobile-dashboard: ряд чисел стоїть за 40 від сусідів (24 поверх gap 16 тіла).
const STATS_MARGIN = spacing.x3;
/** Проміжок між числами: три в ряд — 20, два — 40 */
const STATS_GAP_THREE = spacing.xxl;
const STATS_GAP_TWO = spacing.x6;
const DAY_PLAN_TIME_WIDTH = 48;
const DAY_PLAN_ROW_GAP = spacing.ml;
const DAY_PLAN_SEP_HEIGHT = 16;
const DAY_PLAN_TEXT_OPACITY = 0.75;
const CTA_ICON = 40; // лаймове коло з іконкою розділу
const CTA_ICON_GLYPH = 20;
const HAIRLINE = 1;

type Props = {
  wedding: Wedding;
  greetingName: string;
  partnerName: string;
  /** null — дату ще не обрали */
  daysLeft: number | null;
};

export function PreWeddingOverview({ wedding, greetingName, partnerName, daysLeft }: Props) {
  // Як Promise.all у вебі: підрядники, бюджет і план дня необов'язкові.
  const insights = useQuery({ queryKey: overviewKeys.insights, queryFn: getDashboardInsights });
  const pipeline = useQuery({ queryKey: overviewKeys.pipeline, queryFn: () => getVendorPipeline().catch(() => null) });
  const budget = useQuery({ queryKey: overviewKeys.budget, queryFn: () => getBudget().catch(() => null) });
  const dayPlan = useQuery({
    queryKey: overviewKeys.dayPlan,
    queryFn: () => fetchDayPlan().catch(() => ({ weddingId: "", events: null })),
  });
  const [inviteDismissed, dismissInvite] = useOverviewFlag("invite-dismissed", wedding.id);
  const [smartPlanningStarted, startSmartPlanning] = useOverviewFlag("smart-planning", wedding.id);
  const [inviteBusy, setInviteBusy] = useState(false);

  const statsReady = !insights.isPending && !pipeline.isPending && !budget.isPending;
  const spend = overviewSpend(budget.data?.items, insights.data);
  const vendors = vendorPlanProgress(pipeline.data);
  const guests = guestSummary(insights.data, wedding.guests);
  const ready = readiness(wedding.tasks);
  const events = dayPlan.data?.events?.length ? sortDayPlanEvents(dayPlan.data.events) : [];
  const plan = dayPlanSummary(events);
  // Поки прапорець не прочитаний зі сховища, банер не показуємо — щоб не блимав.
  const showInvite = inviteDismissed === false && showPartnerInvite(wedding, false);
  const inviteName = partnerName.trim() || "партнера";
  const showSpendCta = statsReady && spend <= 0;
  const showVendorsCta = statsReady && vendors.total <= 0;
  const showGuestsCta = statsReady && guests.inList <= 0;
  const numbersCount = [showSpendCta, showVendorsCta, showGuestsCta].filter((cta) => !cta).length;
  const hasGuestsCard = guests.inList > 0;

  async function onInvitePartner() {
    setInviteBusy(true);
    try {
      const invite = await createPartnerInvite();
      await Share.share({ message: siteUrl(invite.path) });
    } catch {
      haptics.error(); // тост помилки показує client-api
    } finally {
      setInviteBusy(false);
    }
  }

  return (
    <View testID="overview-pre">
      <View style={styles.greeting}>
        <Text variant="greeting" accessibilityRole="header">{`Привіт, ${greetingName}!`}</Text>
        {daysLeft === null ? null : (
          <Text style={styles.greetingText}>
            {`Ви ${partnerName ? `з ${uaNameInstrumental(partnerName)} ` : ""}одружуєтесь через `}
            <Text variant="bodyBold">{daysLabel(daysLeft)}</Text>.
          </Text>
        )}
      </View>

      <View style={styles.body}>
        {daysLeft === null ? <WeddingDateCard /> : null}

        {showInvite ? (
          <PartnerInviteBanner
            partnerName={inviteName}
            busy={inviteBusy}
            onInvite={() => void onInvitePartner()}
            onDismiss={dismissInvite}
          />
        ) : null}

        {/* «0% готовність» нікого не мотивує: картка з'являється, щойно виконано хоч одну задачу. */}
        {ready.done > 0 && smartPlanningStarted !== undefined && showReadiness(wedding.tasks, smartPlanningStarted) ? (
          <ReadinessCard {...ready} />
        ) : null}

        {/* Заклики — картки на всю ширину (підрядники, витрати, гості), числа — в ряд по центру. */}
        <View style={styles.stats}>
          {showVendorsCta ? (
            <StatCta icon="vendors" title="Підрядники" hint="Хто вже заброньований?" href="/my-vendors" testID="overview-stat-vendors" />
          ) : null}
          {showSpendCta ? (
            <StatCta icon="budget" title="Витрати" hint="Контролюйте бюджет разом" href="/budget" testID="overview-stat-spend" />
          ) : null}
          {showGuestsCta ? (
            <StatCta icon="guests" title="Гості" hint="Складіть список гостей" href="/guests" testID="overview-stat-guests" />
          ) : null}
          {numbersCount > 0 ? (
            <View style={[styles.numbers, { columnGap: numbersCount === 2 ? STATS_GAP_TWO : STATS_GAP_THREE }]}>
              {showSpendCta ? null : (
                <Stat value={statsReady ? formatMoneyUsdUk(spend) : "—"} label="Витрат" href="/budget" testID="overview-stat-spend" />
              )}
              {showVendorsCta ? null : (
                <Stat
                  value={statsReady ? `${vendors.filled}/${vendors.total}` : "—"}
                  label="Підрядників"
                  href="/my-vendors"
                  testID="overview-stat-vendors"
                />
              )}
              {showGuestsCta ? null : (
                <Stat value={statsReady ? String(guests.count) : "—"} label="Гостей внесено" href="/guests" testID="overview-stat-guests" />
              )}
            </View>
          ) : null}
        </View>

        <TasksPanel
          wedding={wedding}
          ownerName={greetingName}
          partnerName={partnerName}
          firstState={isTasksFirstState({
            smartPlanningStarted: smartPlanningStarted ?? false,
            done: ready.done,
            hasGuests: guests.inList > 0,
            hasSpend: spend > 0,
          })}
          onStartSmartPlanning={startSmartPlanning}
        />

        {hasGuestsCard ? null : <InspirationCarousel />}

        {hasGuestsCard ? (
          <View style={styles.guestsCard} testID="overview-guests">
            <View style={styles.cardHead}>
              <Text variant="cardTitle" accessibilityRole="header">
                Гості
              </Text>
              <Text variant="label">{`${guests.answered}/${guests.count} відповіли`}</Text>
            </View>
            <View style={styles.guestRows}>
              <GuestRow label="Прийдуть" value={guests.yes} />
              <GuestRow label="Очікуємо відповіді" value={guests.waiting} />
              <GuestRow label="Не прийдуть" value={guests.no} />
            </View>
            <CardLink href="/guests" style={styles.link} testID="overview-guests-link">
              Перейти до гостей
            </CardLink>
          </View>
        ) : null}

        {plan.planned > 0 ? (
          <View style={[styles.dayPlan, styles.dayPlanFilled]} testID="overview-day-plan">
            <View style={styles.cardHead}>
              <Text variant="cardTitle" accessibilityRole="header" style={styles.shrink}>
                План весільного дня
              </Text>
              <View style={styles.badge}>
                <Text variant="valueS">{`${plan.planned}/${plan.target}`}</Text>
              </View>
            </View>
            <View style={styles.timeline}>
              {plan.preview.map((event) => (
                <View key={event.id} style={styles.timelineItem}>
                  <Text variant="valueS" style={styles.time}>
                    {event.time}
                  </Text>
                  <View style={styles.sep} />
                  <Text variant="bodyTight" numberOfLines={1} style={styles.shrink}>
                    {event.title}
                  </Text>
                </View>
              ))}
            </View>
            {plan.unplanned > 0 ? (
              <>
                <View style={styles.divider} />
                <Text variant="bodyTight" color={cabinet.textSubtle}>
                  {unplannedMomentsLabel(plan.unplanned)}
                </Text>
              </>
            ) : null}
            <CardLink href="/day-plan" style={styles.link} testID="overview-day-plan-link">
              Відкрити план дня
            </CardLink>
          </View>
        ) : (
          <View style={styles.dayPlan} testID="overview-day-plan">
            <Text variant="cardTitle" accessibilityRole="header">
              План весільного дня
            </Text>
            <DayPlanEmptyIcon />
            <Text variant="bodyMedium" style={styles.dayPlanText}>
              Розпишіть свій план весільного дня та поділіться ним з вашими підрядниками
            </Text>
            <CardLink href="/day-plan" testID="overview-day-plan-link">
              Внести подію
            </CardLink>
          </View>
        )}

        {hasGuestsCard ? <InspirationCarousel /> : null}
      </View>
    </View>
  );
}

type StatProps = { value: string; label: string; href: Href; testID: string };

/** Число без картки: шириною за вмістом, у ряд по центру. */
function Stat({ value, label, href, testID }: StatProps) {
  return (
    <Pressable feedback="scale"
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      testID={testID}
      onPress={() => router.navigate(href)}
      style={styles.stat}
    >
      <Text variant="statValue" color={cabinet.text}>
        {value}
      </Text>
      <Text variant="labelM" color={cabinet.black} style={styles.statLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

type StatCtaProps = { icon: CabinetNavIconName; title: string; hint: string; href: Href; testID: string };

/** Заклик порожнього розділу: іконка в колі, назва з підказкою і коротка кнопка «Внести». */
function StatCta({ icon, title, hint, href, testID }: StatCtaProps) {
  return (
    <View style={styles.statCta} testID={testID}>
      <View style={styles.ctaIcon}>
        <CabinetNavIcon name={icon} size={CTA_ICON_GLYPH} color={brand.ink} />
      </View>
      <View style={styles.ctaTexts}>
        <Text variant="ctaTitle">{title}</Text>
        <Text variant="small" color={cabinet.textSubtle}>
          {hint}
        </Text>
      </View>
      <Button size="s" tone="ink" testID={`${testID}-add`} onPress={() => router.navigate(href)}>
        Внести
      </Button>
    </View>
  );
}

function GuestRow({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.guestRow}>
      <Text variant="bodyTight">{label}</Text>
      <Text variant="valueS">{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    marginTop: spacing.x6,
  },
  greetingText: {
    marginTop: spacing.md,
  },
  body: {
    marginTop: spacing.xl,
    gap: spacing.xl,
  },
  shrink: {
    flexShrink: 1,
  },
  link: {
    alignSelf: "flex-start",
  },
  /* картки-заклики стоять із тим самим кроком 16, що й решта блоків огляду */
  stats: {
    gap: spacing.xl,
  },
  /* числа без картки — їм потрібне повітря: +24 зверху й знизу, як у Figma */
  numbers: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: STATS_MARGIN,
  },
  stat: {
    alignItems: "center",
    justifyContent: "center",
  },
  statLabel: {
    marginTop: spacing.md,
    textAlign: "center",
  },
  statCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  ctaIcon: {
    width: CTA_ICON,
    height: CTA_ICON,
    borderRadius: CTA_ICON / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.lime,
  },
  ctaTexts: {
    flex: 1,
    gap: spacing.xxs,
  },
  guestsCard: {
    gap: spacing.xl,
    padding: spacing.x3,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.guestsCardShadow,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  guestRows: {
    gap: spacing.lg,
  },
  guestRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  dayPlan: {
    alignItems: "flex-start",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  dayPlanFilled: {
    alignItems: "stretch",
  },
  badge: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: brand.lime,
  },
  timeline: {
    gap: DAY_PLAN_ROW_GAP,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
  },
  time: {
    width: DAY_PLAN_TIME_WIDTH,
  },
  sep: {
    width: HAIRLINE,
    height: DAY_PLAN_SEP_HEIGHT,
    backgroundColor: cabinet.line,
  },
  divider: {
    height: HAIRLINE,
    backgroundColor: cabinet.line,
  },
  dayPlanText: {
    opacity: DAY_PLAN_TEXT_OPACITY,
  },
});
