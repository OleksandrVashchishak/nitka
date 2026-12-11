// Візард розумного планування — порт smart-planning-wizard.tsx (мобільний вигляд ≤767px:
// без шапки з лого, «Назад до Завдань», степер, заголовок ліворуч, закріплений низ з кнопками).
// Правила плану — спільні з вебом (@/lib/smart-planning, smart-planning-config.ts).
// Кроки «заїжджають» справа з fade (.motion-step у вебі), Reduce Motion — лише fade.
import { router } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import Animated, { useReducedMotion, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackIcon } from "@/icons/cabinet-icons";
import type { Wedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { FLAGS, type FlagId } from "@/lib/smart-planning-config";
import {
  buildPlan,
  groupByCategory,
  labels,
  pluralTasks,
  pruneDoneIds,
  sortByDue,
  step2Templates,
  todayIso,
  type PlanTask,
} from "@/lib/smart-planning";
import { toast } from "@/lib/toast";
import { knownWeddingDate } from "@/lib/wedding-date";
import { cabinet, radii, spacing } from "@/theme";
import { duration, easing, keepFade, shift, spring } from "@/theme/motion";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { PlanBlock, PlanCard, PlanOption, PlanResultCard, PlanStepper } from "./plan-ui";
import { blockState, existingTemplateIds as templateIdsOf, isBlockOpen, toggleBlock, toggleIn, weddingDateIso } from "./smart-plan";
import { useSmartPlanSubmit } from "./use-smart-plan-submit";

const FLAG_GROUPS = [1, 2, 3, 4, 5].map((group) => FLAGS.filter((flag) => flag.group === group));
const UNDO_DURATION = 5000; // toast.action(..., { duration: 5000 })
const BACK_SIZE = 40; // як BackTitle
const SUBMIT_FLEX = 1.4; // «Додати завдання до списку» в один рядок на 375

type Step = 1 | 2 | 3;

function stepEntering(reduceMotion: boolean) {
  return () => {
    "worklet";
    const config = { duration: duration.slow, easing: easing.enter, ...keepFade };
    return {
      initialValues: { opacity: 0, transform: [{ translateX: reduceMotion ? 0 : shift.base * 2 }] },
      animations: { opacity: withTiming(1, config), transform: [{ translateX: withSpring(0, spring.settle) }] },
    };
  };
}

type SmartPlanningWizardProps = {
  wedding: Wedding;
  onClose: () => void;
};

export function SmartPlanningWizard({ wedding, onClose }: SmartPlanningWizardProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const weddingDate = weddingDateIso(knownWeddingDate(wedding));
  const existing = useMemo(() => templateIdsOf(wedding.tasks), [wedding.tasks]);
  const [today] = useState(() => todayIso());

  const [step, setStep] = useState<Step>(1);
  const [flags, setFlags] = useState<Set<FlagId>>(() => new Set());
  // 4.4: якщо дата весілля є — «Обрали дату весілля» відмічено одразу.
  const [doneIds, setDoneIds] = useState<Set<string>>(() => new Set(weddingDate ? ["pick_date"] : []));
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [openBlocks, setOpenBlocks] = useState<Record<string, boolean>>({});
  const submit = useSmartPlanSubmit(wedding, onClose);

  const step2Groups = useMemo(() => groupByCategory(step2Templates(flags, existing)), [flags, existing]);
  const plan = useMemo(
    () => buildPlan({ flags, doneIds, deletedIds, existingTemplateIds: existing, weddingDate, today }),
    [flags, doneIds, deletedIds, existing, weddingDate, today],
  );
  const planGroups = useMemo(
    () => groupByCategory(plan).map((group) => ({ ...group, items: weddingDate ? sortByDue(group.items) : group.items })),
    [plan, weddingDate],
  );
  const n = plan.length;

  function goTo(next: Step) {
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function toggleFlag(id: FlagId) {
    const next = toggleIn(flags, id);
    setFlags(next);
    // 4.5: відмітки шаблонів, що стали невидимими, прибираємо.
    setDoneIds((prev) => pruneDoneIds(prev, next));
  }

  function removeTask(task: PlanTask) {
    haptics.warning();
    setDeletedIds((prev) => new Set(prev).add(task.id));
    toast.action(
      "Завдання видалено",
      {
        label: "Повернути",
        onClick: () =>
          setDeletedIds((prev) => {
            const next = new Set(prev);
            next.delete(task.id);
            return next;
          }),
      },
      { duration: UNDO_DURATION },
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.backRow}>
        <Pressable accessibilityRole="button" testID="smart-close" hitSlop={spacing.lg} style={styles.back} onPress={onClose}>
          <View style={styles.backIcon}>
            <BackIcon />
          </View>
          <Text variant="labelM">Назад до Завдань</Text>
        </Pressable>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.body} testID="smart-scroll">
        <PlanStepper step={step} />

        <Animated.View key={step} entering={stepEntering(reduceMotion)} testID={`smart-step-${step}`}>
          {step === 1 ? (
            <>
              <Text variant="heading" accessibilityRole="header" style={styles.title}>
                Що буде на вашому весіллі?
              </Text>
              <Text variant="bodyMedium" color={cabinet.textMuted} style={styles.subtitle}>
                Оберіть все, що плануєте мати на весіллі — це допоможе нам скласти точний план.
              </Text>
              <PlanCard>
                {FLAG_GROUPS.map((group, index) => (
                  <View key={group[0].group} style={index > 0 && styles.optionGroupGap}>
                    {group.map((flag) => (
                      <PlanOption
                        key={flag.id}
                        testID={`smart-flag-${flag.id}`}
                        label={flag.label}
                        checked={flags.has(flag.id)}
                        onToggle={() => toggleFlag(flag.id)}
                      />
                    ))}
                  </View>
                ))}
              </PlanCard>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <Text variant="heading" accessibilityRole="header" style={styles.title}>
                Що ви вже зробили?
              </Text>
              <Text variant="bodyMedium" color={cabinet.textMuted} style={styles.subtitle}>
                Оберіть пункти, які ви вже встигли реалізувати. Це допоможе нам відсіяти зайве.
              </Text>
              <View style={styles.groups}>
                {step2Groups.map((group, index) => {
                  const ids = group.items.map((item) => item.id);
                  const { allOn, someOn } = blockState(doneIds, ids);
                  const open = isBlockOpen(openBlocks, group.id, index);
                  return (
                    <PlanBlock
                      key={group.id}
                      id={group.id}
                      title={group.title}
                      allOn={allOn}
                      someOn={someOn}
                      open={open}
                      onToggleAll={() => setDoneIds((prev) => toggleBlock(prev, ids))}
                      onToggleOpen={() => setOpenBlocks((prev) => ({ ...prev, [group.id]: !open }))}
                    >
                      {group.items.map((item) => (
                        <PlanOption
                          key={item.id}
                          testID={`smart-done-${item.id}`}
                          label={labels(item, flags).step2}
                          checked={doneIds.has(item.id)}
                          onToggle={() => setDoneIds((prev) => toggleIn(prev, item.id))}
                        />
                      ))}
                    </PlanBlock>
                  );
                })}
              </View>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Text variant="heading" accessibilityRole="header" style={styles.title}>
                Ваш персональний план
              </Text>
              {n === 0 ? (
                <View style={styles.empty} testID="smart-empty">
                  <Text variant="planOption" color={cabinet.textFaint} style={styles.center}>
                    Схоже, ви вже все зробили!
                  </Text>
                  <Button tone="black" size="m" testID="smart-empty-close" onPress={onClose}>
                    Повернутися до завдань
                  </Button>
                </View>
              ) : (
                <>
                  <Text variant="bodyMedium" color={cabinet.textMuted} style={styles.subtitle} testID="smart-count">
                    Ми сформували{" "}
                    <Text variant="bodyBold" color={cabinet.textMuted}>
                      {`${n} ${pluralTasks(n)}`}
                    </Text>{" "}
                    на основі ваших відповідей. Перегляньте список і видаліть зайве.
                  </Text>
                  {!weddingDate ? (
                    <View style={styles.dateBanner}>
                      <Text style={styles.center}>
                        Вкажіть дату весілля, щоб ми розставили дедлайни.{" "}
                        <Text variant="bodyStrong" style={styles.underline} onPress={() => router.push("/settings/profile")}>
                          Вказати дату
                        </Text>
                      </Text>
                    </View>
                  ) : null}
                  <View style={styles.results}>
                    {planGroups.map((group) => (
                      <PlanResultCard key={group.id} title={group.title} items={group.items} onRemove={removeTask} />
                    ))}
                  </View>
                </>
              )}
            </>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: spacing.xl + insets.bottom }]}>
        <View style={styles.footerButton}>
          {step === 1 ? (
            <Button tone="ghost" size="m" fullWidth testID="smart-cancel" onPress={onClose}>
              Скасувати
            </Button>
          ) : (
            <Button tone="ghost" size="m" fullWidth testID="smart-back" onPress={() => goTo(step === 3 ? 2 : 1)}>
              Назад
            </Button>
          )}
        </View>
        {step !== 3 ? (
          <View style={styles.footerButton}>
            <Button tone="black" size="m" fullWidth testID="smart-next" onPress={() => goTo(step === 1 ? 2 : 3)}>
              Далі
            </Button>
          </View>
        ) : n > 0 ? (
          <View style={styles.footerSubmit}>
            <Button
              tone="ink"
              size="m"
              fullWidth
              testID="smart-submit"
              loading={submit.isPending}
              loadingText="Додаємо…"
              onPress={() => {
                if (!submit.isPending && n > 0) submit.mutate(plan);
              }}
            >
              Додати завдання до списку
            </Button>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  backRow: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  // Стрілка — як у BackTitle інших розділів (рішення власника; у вебі тут своя іконка).
  back: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
  },
  backIcon: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.x3,
  },
  title: {
    marginBottom: spacing.md,
  },
  subtitle: {
    marginBottom: spacing.xxl,
  },
  center: {
    textAlign: "center",
  },
  underline: {
    textDecorationLine: "underline",
  },
  optionGroupGap: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: cabinet.planDivider,
  },
  groups: {
    gap: spacing.xl,
  },
  results: {
    gap: spacing.lg,
  },
  empty: {
    alignItems: "center",
    gap: spacing.xxl,
    marginVertical: spacing.x6,
  },
  dateBanner: {
    marginBottom: spacing.xl,
    paddingVertical: spacing.lx,
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.xxl,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.planCardShadow,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.ml,
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.xl,
    backgroundColor: cabinet.background,
  },
  footerButton: {
    flex: 1,
  },
  // У вебі обидві кнопки по половині, і довгий текст обрізається; тут — ширше, щоб влізло в рядок
  footerSubmit: {
    flex: SUBMIT_FLEX,
  },
});
