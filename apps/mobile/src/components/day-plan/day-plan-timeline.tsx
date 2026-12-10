// Стрічка подій (day-plan-timeline.tsx на ≤767px): час, маркер, картка. Порядок міняють
// перетягуванням за ручку; часи після цього перераховуються (reorderDayPlanEvents).
// Мобільне відчуття замість лінії вставки з вебу: сусідні картки розступаються, а біля
// краю екрана список сам прокручується.
import { useLayoutEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  scrollTo,
  useAnimatedStyle,
  useReducedMotion,
  useFrameCallback,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { GripIcon, PencilIcon } from "@/icons/day-plan-icons";
import { TrashIcon } from "@/icons/row-icons";
import { formatDurationUk, type DayPlanEvent } from "@/lib/day-plan";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { duration, easing, enterDown, exitFade, stagger } from "@/theme/motion";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

import { dropIndex, eventEndTime, spacingBefore, type EventSpacing } from "./day-plan";

const CARD_HEIGHT = 70;
const ROW_GAP = 2;
const STEP = CARD_HEIGHT + ROW_GAP;
const TIME_WIDTH = 40;
const COLUMN_GAP = 10;
const MARKER_SIZE = 10;
const LINE_WIDTH = 2;
const GRIP = { width: 22, height: 24 };
const ACTION_SIZE = 24;
const ACTION_HIT_SLOP = 8;
const DRAG_START = 4; // DRAG_THRESHOLD_PX
const LIFT_SCALE = 1.03;
// Зона біля краю екрана, де список прокручується сам, і крок прокрутки за кадр.
const EDGE = 140;
const SCROLL_SPEED = 7;

export type ScrollState = {
  ref: AnimatedRef<Animated.ScrollView>;
  offset: SharedValue<number>;
  /** Наскільки список можна прокрутити */
  max: SharedValue<number>;
};

type Drag = {
  from: SharedValue<number>;
  to: SharedValue<number>;
  offset: SharedValue<number>;
  finger: SharedValue<number>;
  startScroll: SharedValue<number>;
  translation: SharedValue<number>;
};

type TimelineProps = {
  events: DayPlanEvent[];
  scroll: ScrollState;
  /** Лише перегляд (спільний план без права редагувати): без ручки й кнопок, як readOnly у вебі */
  readOnly?: boolean;
  onEdit: (event: DayPlanEvent) => void;
  onDelete: (event: DayPlanEvent) => void;
  onReorder: (from: number, to: number) => void;
};

export function DayPlanTimeline({ events, scroll, readOnly = false, onEdit, onDelete, onReorder }: TimelineProps) {
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const offset = useSharedValue(0);
  const finger = useSharedValue(-1);
  const startScroll = useSharedValue(0);
  const translation = useSharedValue(0);
  const drag: Drag = { from, to, offset, finger, startScroll, translation };
  const { height } = useWindowDimensions();
  const count = events.length;

  useFrameCallback(() => {
    const y = finger.get();
    if (from.get() < 0 || y < 0) return;
    const direction = y < EDGE ? -1 : y > height - EDGE ? 1 : 0;
    if (direction === 0) return;
    const current = scroll.offset.get();
    const next = Math.min(scroll.max.get(), Math.max(0, current + direction * SCROLL_SPEED));
    if (next === current) return;
    scroll.offset.set(next);
    scrollTo(scroll.ref, 0, next, false);
    const moved = translation.get() + next - startScroll.get();
    offset.set(moved);
    to.set(dropIndex(from.get(), moved, STEP, count));
  });

  // Новий порядок уже намальований — прибираємо зсуви перетягування.
  const order = events.map((e) => e.id).join();
  useLayoutEffect(() => {
    from.set(-1);
    to.set(-1);
    offset.set(0);
  }, [order, from, to, offset]);

  // Stagger лише для подій, що були при відкритті; нові з'являються одразу.
  const [initialIds] = useState(() => new Set(events.map((e) => e.id)));

  return (
    <View>
      {count > 1 ? <View style={styles.line} /> : null}
      {events.map((event, index) => (
        <TimelineRow
          key={event.id}
          event={event}
          index={index}
          count={count}
          delay={initialIds.has(event.id) ? Math.min(index, stagger.max) * stagger.step : 0}
          spacing={spacingBefore(events, index)}
          drag={drag}
          scrollOffset={scroll.offset}
          readOnly={readOnly}
          onEdit={onEdit}
          onDelete={onDelete}
          onReorder={onReorder}
        />
      ))}
    </View>
  );
}

type RowProps = Pick<TimelineProps, "onEdit" | "onDelete" | "onReorder"> & {
  readOnly: boolean;
  event: DayPlanEvent;
  index: number;
  count: number;
  delay: number;
  /** Накладка чи перерва відносно попередньої події */
  spacing: EventSpacing;
  drag: Drag;
  scrollOffset: SharedValue<number>;
};

function TimelineRow({
  event,
  index,
  count,
  delay,
  spacing: gap,
  drag,
  scrollOffset,
  readOnly,
  onEdit,
  onDelete,
  onReorder,
}: RowProps) {
  const reduceMotion = useReducedMotion();
  function commit(target: number) {
    if (target === index) {
      drag.from.set(-1);
      return;
    }
    onReorder(index, target);
  }

  const pan = usePanGesture({
    minDistance: DRAG_START,
    onActivate: (e) => {
      drag.translation.set(0);
      drag.offset.set(0);
      drag.finger.set(e.absoluteY);
      drag.startScroll.set(scrollOffset.get());
      drag.to.set(index);
      drag.from.set(index);
      scheduleOnRN(haptics.drag);
    },
    onUpdate: (e) => {
      const moved = e.translationY + scrollOffset.get() - drag.startScroll.get();
      drag.translation.set(e.translationY);
      drag.finger.set(e.absoluteY);
      drag.offset.set(moved);
      const target = dropIndex(index, moved, STEP, count);
      if (target !== drag.to.get()) {
        drag.to.set(target);
        scheduleOnRN(haptics.selection);
      }
    },
    onDeactivate: (e) => {
      const target = e.canceled ? index : drag.to.get();
      drag.to.set(target);
      // Палець відпущено: прокрутка біля краю зупиняється, картка доїжджає на місце.
      drag.finger.set(-1);
      drag.offset.set(
        withTiming((target - index) * STEP, { duration: duration.base, easing: easing.standard }, () => {
          scheduleOnRN(commit, target);
        }),
      );
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const from = drag.from.get();
    const to = drag.to.get();
    if (from === index) {
      return { transform: [{ translateY: drag.offset.get() }, { scale: reduceMotion ? 1 : LIFT_SCALE }] };
    }
    const shift = from >= 0 && from < index && to >= index ? -STEP : from > index && to <= index ? STEP : 0;
    return {
      transform: [
        // Після відпускання (from = -1) без анімації: рядки вже стоять на нових місцях.
        { translateY: from < 0 ? 0 : withTiming(shift, { duration: duration.base, easing: easing.standard }) },
        { scale: 1 },
      ],
    };
  });
  const raisedStyle = useAnimatedStyle(() => ({ zIndex: drag.from.get() === index ? 1 : 0 }));
  const dimStyle = useAnimatedStyle(() => ({ opacity: drag.from.get() === index ? 0.2 : 1 }));
  const slotStyle = useAnimatedStyle(() => ({ opacity: drag.from.get() === index ? 1 : 0 }));

  return (
    <Animated.View
      entering={enterDown(reduceMotion, duration.slow, delay)}
      exiting={exitFade()}
      style={raisedStyle}
    >
      <View style={styles.row}>
        <Animated.View style={[styles.times, dimStyle]}>
          <Text variant="dayPlanTime" style={styles.time}>
            {event.time}
          </Text>
          <Text variant="taskDate" color={cabinet.textMuted} style={styles.time} testID={`day-plan-end-${index}`}>
            {eventEndTime(event)}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.marker, dimStyle]} />
        <View style={styles.cardSlot}>
          <Animated.View style={[styles.drop, slotStyle]} />
          <Animated.View style={[styles.card, cardStyle]}>
            {readOnly ? null : (
              <GestureDetector gesture={pan}>
                <View
                  style={styles.grip}
                  hitSlop={ACTION_HIT_SLOP}
                  collapsable={false}
                  accessible
                  accessibilityLabel={`Пересунути «${event.title}»`}
                  accessibilityActions={[
                    { name: "increment", label: "Нижче" },
                    { name: "decrement", label: "Вище" },
                  ]}
                  onAccessibilityAction={({ nativeEvent }) => {
                    const target = index + (nativeEvent.actionName === "increment" ? 1 : -1);
                    if (target >= 0 && target < count) onReorder(index, target);
                  }}
                  testID={`day-plan-grip-${index}`}
                >
                  <GripIcon />
                </View>
              </GestureDetector>
            )}
            <View style={styles.main}>
              <Text variant="rowTitle" numberOfLines={1} style={styles.title} testID={`day-plan-title-${index}`}>
                {event.title}
              </Text>
              <View style={styles.meta}>
                <View style={styles.badge}>
                  <Text variant="tag" color={cabinet.tagLilacText} testID={`day-plan-duration-${index}`}>
                    {formatDurationUk(event.durationMin)}
                  </Text>
                </View>
                {gap ? (
                  <Text
                    variant="tag"
                    numberOfLines={1}
                    color={gap.kind === "overlap" ? brand.blaze : cabinet.textMuted}
                    style={styles.note}
                    testID={`day-plan-${gap.kind}-${index}`}
                  >
                    {gap.kind === "overlap"
                      ? `накладка ${formatDurationUk(gap.minutes)}`
                      : `перерва ${formatDurationUk(gap.minutes)}`}
                  </Text>
                ) : null}
              </View>
            </View>
            {readOnly ? null : (
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Редагувати «${event.title}»`}
                  hitSlop={ACTION_HIT_SLOP}
                  style={styles.action}
                  onPress={() => onEdit(event)}
                  testID={`day-plan-edit-${index}`}
                >
                  <PencilIcon />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Видалити «${event.title}»`}
                  hitSlop={ACTION_HIT_SLOP}
                  style={styles.action}
                  onPress={() => onDelete(event)}
                  testID={`day-plan-delete-${index}`}
                >
                  <TrashIcon size={16} color={brand.blaze} />
                </Pressable>
              </View>
            )}
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // .cabinet-day-plan-timeline::before
  line: {
    position: "absolute",
    top: CARD_HEIGHT / 2,
    bottom: CARD_HEIGHT / 2 + ROW_GAP,
    left: TIME_WIDTH + COLUMN_GAP + MARKER_SIZE / 2 - LINE_WIDTH / 2,
    width: LINE_WIDTH,
    backgroundColor: cabinet.dayPlanLine,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: COLUMN_GAP,
    height: CARD_HEIGHT,
    marginBottom: ROW_GAP,
  },
  times: {
    gap: 2,
  },
  time: {
    width: TIME_WIDTH,
    textAlign: "right",
  },
  marker: {
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: cabinet.surface,
    backgroundColor: brand.blaze,
  },
  cardSlot: {
    flex: 1,
    height: CARD_HEIGHT,
  },
  drop: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: cabinet.dayPlanDrop,
    borderRadius: radii.lg,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    height: CARD_HEIGHT,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.cardShadow,
  },
  grip: {
    width: GRIP.width,
    height: GRIP.height,
    marginTop: 2,
    marginLeft: -2,
    alignItems: "center",
    justifyContent: "center",
  },
  main: {
    flex: 1,
    alignItems: "flex-start",
    gap: spacing.md,
  },
  title: {
    alignSelf: "stretch",
    marginTop: 3,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "stretch",
    gap: spacing.md,
  },
  note: {
    flexShrink: 1,
  },
  badge: {
    minWidth: 46,
    height: 21,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: cabinet.tagLilac,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xl,
  },
  action: {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
});
