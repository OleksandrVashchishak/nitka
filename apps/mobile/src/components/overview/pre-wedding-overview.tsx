// Огляд до весілля. Еталон — apps/web/src/components/couple-overview.tsx і
// .cabinet-overview / .cabinet-body у cabinet.scss (max-width: 767px), порядок блоків як
// там: привітання, банер запрошення, готовність, витрати / підрядники / гості,
// задачі, фото натхнення, гості, план дня.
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
import { DayPlanEmptyIcon } from "@/icons/overview-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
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

const STATS_GAP = spacing.md;
const STATS_PER_ROW = 3;
const STAT_CTA_MIN_HEIGHT = 122;
const DAY_PLAN_MIN_HEIGHT = 200;
const DAY_PLAN_TEXT_MAX = 329;
const DAY_PLAN_TIME_WIDTH = 48;
const DAY_PLAN_COLUMN_GAP = 14;
const DAY_PLAN_ROW_GAP = 13;
const DAY_PLAN_SEP_HEIGHT = 16;
const GUESTS_ROW_GAP = 15;
const BADGE_MIN_WIDTH = 51;
const BADGE_HEIGHT = 25;
const STATS_EXTRA_TOP = spacing.xxl; // .cabinet-stats: margin 20px 0 36px поверх gap 16
const STATS_EXTRA_BOTTOM = 36;
const GUESTS_PADDING = { top: 30, horizontal: 26, bottom: 18 }; // .cabinet-overview-guests
const GUESTS_LINK_TOP = 23;
const DAY_PLAN_PADDING = { top: 21, bottom: 17 }; // .cabinet-overview-day-plan
const DAY_PLAN_LINK_TOP = 21;
const DAY_PLAN_LINK_TOP_FILLED = 19;
const DAY_PLAN_NOTE_TOP = 15;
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
  const [statsWidth, setStatsWidth] = useState(0);
  const statWidth = statsWidth ? (statsWidth - STATS_GAP * (STATS_PER_ROW - 1)) / STATS_PER_ROW : 0;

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
        {daysLeft === null ? (
          <CardLink href="/settings/profile" style={styles.addDate} testID="overview-add-date">
            Додайте дату вашого весілля
          </CardLink>
        ) : (
          <Text style={styles.greetingText}>
            {`Ви ${partnerName ? `з ${uaNameInstrumental(partnerName)} ` : ""}одружуєтесь через `}
            <Text variant="bodyBold">{daysLabel(daysLeft)}</Text>.
          </Text>
        )}
      </View>

      <View style={styles.body}>
        {showInvite ? (
          <PartnerInviteBanner
            partnerName={inviteName}
            busy={inviteBusy}
            onInvite={() => void onInvitePartner()}
            onDismiss={dismissInvite}
          />
        ) : null}

        {smartPlanningStarted !== undefined && showReadiness(wedding.tasks, smartPlanningStarted) ? (
          <ReadinessCard {...ready} />
        ) : null}

        {/* .cabinet-stats на мобілці: заклики — картки на всю ширину, числа — по три в ряд. */}
        <View style={styles.stats} onLayout={(event) => setStatsWidth(event.nativeEvent.layout.width)}>
          {statsReady && spend <= 0 ? (
            <StatCta title="Тут можна разом контролювати витрати ❤️" link="Внести витрати" href="/budget" testID="overview-stat-spend" />
          ) : (
            <Stat value={statsReady ? formatMoneyUsdUk(spend) : "—"} label="Витрат" href="/budget" width={statWidth} testID="overview-stat-spend" />
          )}
          {statsReady && vendors.total <= 0 ? (
            <StatCta title="Чи забронювали ви уже підрядників?" link="Внести підрядників" href="/my-vendors" testID="overview-stat-vendors" />
          ) : (
            <Stat
              value={statsReady ? `${vendors.filled}/${vendors.total}` : "—"}
              label="Підрядників"
              href="/my-vendors"
              width={statWidth}
              testID="overview-stat-vendors"
            />
          )}
          {statsReady && guests.inList <= 0 ? (
            <StatCta title="Давайте внесем сюди список гостей" link="Внести гостей" href="/guests" testID="overview-stat-guests" />
          ) : (
            <Stat value={statsReady ? String(guests.count) : "—"} label="Гостей внесено" href="/guests" width={statWidth} testID="overview-stat-guests" />
          )}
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

        <InspirationCarousel />

        {guests.inList > 0 ? (
          <View style={styles.guestsCard} testID="overview-guests">
            <View style={styles.cardHead}>
              <Text variant="cardTitle" accessibilityRole="header">
                Гості
              </Text>
              <Text variant="label">{`${guests.answered} відповіли`}</Text>
            </View>
            <View style={styles.guestRows}>
              <GuestRow label="Прийдуть" value={guests.yes} />
              <GuestRow label="Очікуємо відповіді" value={guests.waiting} />
              <GuestRow label="Не прийдуть" value={guests.no} />
            </View>
            <CardLink href="/guests" style={styles.guestsLink} testID="overview-guests-link">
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
              <Text variant="bodyTight" color={cabinet.textSubtle} style={styles.note}>
                {unplannedMomentsLabel(plan.unplanned)}
              </Text>
            ) : null}
            <CardLink href="/day-plan" style={styles.dayPlanLinkFilled} testID="overview-day-plan-link">
              Відкрити план дня
            </CardLink>
          </View>
        ) : (
          <View style={styles.dayPlan} testID="overview-day-plan">
            <Text variant="cardTitle" accessibilityRole="header">
              План весільного дня
            </Text>
            <View style={styles.dayPlanIcon}>
              <DayPlanEmptyIcon />
            </View>
            <Text style={styles.dayPlanText}>
              Розпишіть свій план весільного дня та поділіться ним з вашими підрядниками
            </Text>
            <CardLink href="/day-plan" style={styles.dayPlanLink} testID="overview-day-plan-link">
              Додати план
            </CardLink>
          </View>
        )}
      </View>
    </View>
  );
}

type StatProps = { value: string; label: string; href: Href; width: number; testID: string };

/** Число без картки: по три в ряд по центру (.cabinet-stats .cabinet-stat:not(.is-cta)). */
function Stat({ value, label, href, width, testID }: StatProps) {
  return (
    <Pressable feedback="scale"
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${value}`}
      testID={testID}
      onPress={() => router.navigate(href)}
      style={[styles.stat, width ? { width } : styles.statFallback]}
    >
      <Text variant="statValue" color={cabinet.black}>
        {value}
      </Text>
      <Text variant="labelM" color={cabinet.black} style={styles.statLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

function StatCta({ title, link, href, testID }: { title: string; link: string; href: Href; testID: string }) {
  return (
    <View style={styles.statCta} testID={testID}>
      <Text variant="ctaTitle">{title}</Text>
      <CardLink href={href}>{link}</CardLink>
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
    marginTop: spacing.lg,
  },
  addDate: {
    alignSelf: "flex-start",
    marginTop: spacing.lg,
  },
  body: {
    marginTop: spacing.xxl,
    gap: spacing.xl,
  },
  shrink: {
    flexShrink: 1,
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: STATS_GAP,
    marginTop: STATS_EXTRA_TOP,
    marginBottom: STATS_EXTRA_BOTTOM,
  },
  stat: {
    alignItems: "center",
    justifyContent: "center",
  },
  statFallback: {
    flexGrow: 1,
  },
  statLabel: {
    marginTop: spacing.md,
    textAlign: "center",
  },
  statCta: {
    width: "100%",
    minHeight: STAT_CTA_MIN_HEIGHT,
    justifyContent: "space-between",
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.x3,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  guestsCard: {
    paddingTop: GUESTS_PADDING.top,
    paddingHorizontal: GUESTS_PADDING.horizontal,
    paddingBottom: GUESTS_PADDING.bottom,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  guestRows: {
    marginTop: spacing.xxl,
    gap: GUESTS_ROW_GAP,
  },
  guestRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  guestsLink: {
    marginTop: GUESTS_LINK_TOP,
    alignSelf: "flex-start",
  },
  dayPlan: {
    minHeight: DAY_PLAN_MIN_HEIGHT,
    alignItems: "flex-start",
    paddingTop: DAY_PLAN_PADDING.top,
    paddingHorizontal: spacing.xl,
    paddingBottom: DAY_PLAN_PADDING.bottom,
    borderRadius: radii.lg,
    backgroundColor: cabinet.postCard,
    boxShadow: cabinet.cardShadow,
  },
  dayPlanFilled: {
    minHeight: 0,
    alignItems: "stretch",
  },
  badge: {
    minWidth: BADGE_MIN_WIDTH,
    height: BADGE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.ml,
    borderRadius: radii.sm,
    backgroundColor: brand.lime,
  },
  timeline: {
    marginTop: spacing.xl,
    gap: DAY_PLAN_ROW_GAP,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: DAY_PLAN_COLUMN_GAP,
  },
  time: {
    width: DAY_PLAN_TIME_WIDTH,
  },
  sep: {
    width: HAIRLINE,
    height: DAY_PLAN_SEP_HEIGHT,
    backgroundColor: cabinet.line,
  },
  note: {
    marginTop: DAY_PLAN_NOTE_TOP,
    paddingTop: spacing.xl,
    borderTopWidth: HAIRLINE,
    borderTopColor: cabinet.line,
  },
  dayPlanLinkFilled: {
    marginTop: DAY_PLAN_LINK_TOP_FILLED,
    alignSelf: "flex-start",
  },
  dayPlanIcon: {
    marginTop: spacing.lg,
  },
  dayPlanText: {
    marginTop: spacing.xxl,
    maxWidth: DAY_PLAN_TEXT_MAX,
  },
  dayPlanLink: {
    marginTop: DAY_PLAN_LINK_TOP,
  },
});
