// Огляд до весілля. Логіка — apps/web/src/components/couple-overview.tsx, вигляд — Figma
// mobile-dashboard (стани: стартовий, активний, дуже активний). Порядок: привітання, банер
// запрошення / готовність, витрати / підрядники / гості, задачі, далі фото натхнення і план дня,
// а коли є гості — картка гостей, план дня і фото в кінці.
import { useQuery } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import { Share, StyleSheet, View } from "react-native";

import { getBudget } from "@/lib/budget-api";
import { createPartnerInvite, getDashboardInsights, getVendorPipeline, type Wedding } from "@/lib/dashboard-api";
import { fetchDayPlan, sortDayPlanEvents } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { siteUrl } from "@/lib/site-url";
import { uaNameInstrumental } from "@/lib/ua-name-case";
import type { CabinetNavIconName } from "@/icons/cabinet-nav-icon";
import { brand, cabinet, radii, spacing } from "@/theme";
import { AnimatedNumber } from "@/ui/animated-number";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { CardLink } from "./card-link";
import { CtaCard } from "./cta-card";
import { InspirationCarousel } from "./inspiration-carousel";
import { OverviewRise, useOverviewIntro } from "./overview-intro";
import {
  dayPlanEventsLabel,
  dayPlanSummary,
  moreDayPlanEventsLabel,
  daysLabel, daysLead,
  formatMoneyUsdUk,
  guestSummary,
  overviewSpend,
  readiness,
  showPartnerInvite,
  showReadiness,
  vendorPlanProgress,
} from "./overview";
import { PartnerInviteBanner } from "./partner-invite-banner";
import { overviewKeys } from "./query-keys";
import { isTasksFirstState } from "./overview-tasks";
import { ReadinessCard } from "./readiness-card";
import { TasksPanel } from "./tasks-panel";
import { useOverviewFlag } from "./use-overview-flag";
import { WeddingDateCard } from "./wedding-date-card";

const DAY_PLAN_TIME_WIDTH = 48;
const DAY_PLAN_ROW_GAP = spacing.ml;
const DAY_PLAN_SEP_HEIGHT = 16;
const HAIRLINE = 1;

type Props = {
  wedding: Wedding;
  greetingName: string;
  partnerName: string;
  /** null — дату ще не обрали */
  daysLeft: number | null;
  /** Картка «Як вам fata.studio?» — одразу під привітанням, коли її пора показати */
  feedback?: ReactNode;
};

export function PreWeddingOverview({ wedding, greetingName, partnerName, daysLeft, feedback }: Props) {
  const intro = useOverviewIntro();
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
      <OverviewRise intro={intro}>
        <View style={styles.greeting}>
          <Text variant="greeting" accessibilityRole="header">{`Привіт, ${unbreakableName(greetingName)}!`}</Text>
          {daysLeft === null ? null : (
            <Text style={styles.greetingText}>
              {`Ви ${partnerName ? `з ${uaNameInstrumental(partnerName)} ` : ""}${daysLead(daysLeft)}`}
              <Text variant="bodyBold">{daysLabel(daysLeft)}</Text>.
            </Text>
          )}
        </View>
      </OverviewRise>

      <View style={styles.body}>
        {/* Перше відкриття за запуск: блоки підтягуються один за одним (overview-intro.tsx) */}
        <OverviewRise intro={intro} from={1}>
          {feedback}

          {daysLeft === null ? <WeddingDateCard /> : null}

          {showInvite ? (
            <PartnerInviteBanner
              ownerName={greetingName}
              partnerName={partnerName}
              busy={inviteBusy}
              onInvite={() => void onInvitePartner()}
              onDismiss={dismissInvite}
            />
          ) : null}

          {/* «0% готовність» нікого не мотивує: картка з'являється, щойно виконано хоч одну задачу. */}
          {ready.done > 0 && smartPlanningStarted !== undefined && showReadiness(wedding.tasks, smartPlanningStarted) ? (
            <ReadinessCard {...ready} />
          ) : null}

          {/* Заклики — картки на всю ширину (підрядники, витрати, гості), заповнені числа — завжди в один ряд. */}
          <View style={styles.stats}>
            {showVendorsCta ? (
              <StatCta icon="vendors" title="Підрядники" hint="Хто вже заброньований?" href="/my-vendors" testID="overview-stat-vendors" />
            ) : null}
            {showSpendCta ? (
              <StatCta icon="budget" title="Бюджет" hint="Внесіть витрати" href="/budget" testID="overview-stat-spend" />
            ) : null}
            {showGuestsCta ? (
              <StatCta icon="guests" title="Гості" hint="Список і відповіді" href="/guests" testID="overview-stat-guests" />
            ) : null}
            {numbersCount > 0 ? (
              <View style={styles.numbersRow}>
                {showSpendCta ? null : (
                  <Stat value={statsReady ? spend : "—"} format={formatMoneyUsdUk} label="Витрат" href="/budget" testID="overview-stat-spend" />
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
                  <Stat value={statsReady ? guests.count : "—"} label="Гостей внесено" href="/guests" testID="overview-stat-guests" />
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
                  <Text variant="valueS">{dayPlanEventsLabel(plan.planned)}</Text>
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
              {plan.hidden > 0 ? (
                <>
                  <View style={styles.divider} />
                  <Text variant="bodyTight" color={cabinet.textSubtle}>
                    {moreDayPlanEventsLabel(plan.hidden)}
                  </Text>
                </>
              ) : null}
              <CardLink href="/day-plan" style={styles.link} testID="overview-day-plan-link">
                Відкрити план дня
              </CardLink>
            </View>
          ) : (
            <StatCta
              icon="dayplan"
              title="План дня"
              hint="Розпишіть і поділіться з підрядниками"
              href="/day-plan"
              testID="overview-day-plan"
            />
          )}

          {hasGuestsCard ? <InspirationCarousel /> : null}
        </OverviewRise>
      </View>
    </View>
  );
}

/** Подвійне ім'я («Анастасія-Марія») не рветься по дефісу: після нього стоїть word joiner (U+2060). */
function unbreakableName(name: string) {
  return name.replace(/-/g, "-\u2060");
}

type StatProps = { value: string | number; format?: (value: number) => string; label: string; href: Href; testID: string };

/** Заповнений розділ: біла плашка з числом. Поки є заклики — на всю ширину, коли заповнені всі три — три в ряд. */
function Stat({ value, format = String, label, href, testID }: StatProps) {
  const text = typeof value === "number" ? format(value) : value;
  return (
    <Pressable feedback="scale"
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${text}`}
      testID={testID}
      onPress={() => router.navigate(href)}
      style={styles.stat}
    >
      {/* Числа докручуються до нового значення (додали гостя чи витрату) */}
      {typeof value === "number" ? (
        <AnimatedNumber variant="statValue" color={cabinet.text} value={value} format={format} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} />
      ) : (
        <Text variant="statValue" color={cabinet.text} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {value}
        </Text>
      )}
      <Text variant="labelM" color={cabinet.black} style={styles.statLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {label}
      </Text>
    </Pressable>
  );
}

type StatCtaProps = { icon: CabinetNavIconName; title: string; hint: string; href: Href; testID: string };

/** Заклик порожнього розділу: «Внести» веде в розділ. */
function StatCta({ icon, title, hint, href, testID }: StatCtaProps) {
  return (
    <CtaCard
      icon={icon}
      title={title}
      hint={hint}
      testID={testID}
      action={
        <Button size="s" tone="outline" testID={`${testID}-add`} onPress={() => router.navigate(href)}>
          Внести
        </Button>
      }
    />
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
  /* підрядники, витрати й гості — один блок, тому всередині щільніше (8), а від сусідів 16 */
  stats: {
    gap: spacing.md,
  },
  numbersRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  statLabel: {
    marginTop: spacing.sm,
    textAlign: "center",
  },
  guestsCard: {
    gap: spacing.lg,
    padding: spacing.xl,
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
});
