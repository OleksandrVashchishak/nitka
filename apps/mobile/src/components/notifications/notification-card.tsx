// Картка сповіщення (.notif-item у notifications.scss вебу): коло з іконкою, текст з жирними
// фрагментами, час, кнопки (чорна — головна, біла — другорядна), крапка непрочитаного.
// Після «Вже зроблено» — підтвердження «Готово!» зі «Скасувати» (≈5 с).
import { StyleSheet, View } from "react-native";

import type { NotificationsFeed } from "@/components/notifications/use-notifications";
import { NOTIFICATION_ICONS } from "@/icons/notification-icons";
import {
  formatNotificationTime,
  taskDoneSegments,
  type NotificationAction,
  type NotificationFeedItem,
  type NotificationSegment,
} from "@/lib/notifications-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const LEAD = 36;
const DOT = 8;

const LEAD_BACKGROUND: Record<string, string> = {
  partner: cabinet.leadPartner,
  partner_muted: cabinet.leadMuted,
  deadline: brand.lime,
  digest: brand.lime,
  setup: brand.lime,
  overdue: cabinet.leadOverdue,
  guests: cabinet.leadGuests,
  seating: cabinet.leadGuests,
  done: cabinet.leadGuests,
  countdown: brand.wine,
  progress: brand.wine,
};

function Lead({ kind, letter }: { kind: string; letter?: string }) {
  const isPartner = kind === "partner" || kind === "partner_muted";
  return (
    <View style={[styles.lead, { backgroundColor: LEAD_BACKGROUND[kind] ?? cabinet.leadSoft }]}>
      {isPartner ? (
        <Text variant="notifLetter" color={kind === "partner_muted" ? cabinet.notifMuted : cabinet.text}>
          {(letter || "П").slice(0, 1)}
        </Text>
      ) : (
        NOTIFICATION_ICONS[kind]
      )}
    </View>
  );
}

function Segments({ segments }: { segments: NotificationSegment[] }) {
  return (
    <Text variant="notifText">
      {segments.map((s, i) =>
        s.bold ? (
          <Text key={i} variant="notifTextStrong">
            {s.text}
          </Text>
        ) : (
          s.text
        ),
      )}
    </Text>
  );
}

type NotificationCardProps = {
  item: NotificationFeedItem;
  feed: NotificationsFeed;
  onOpen: (href: string) => void;
};

export function NotificationCard({ item, feed, onOpen }: NotificationCardProps) {
  const done = feed.doneTasks[item.id];

  if (done) {
    return (
      <View style={styles.row} testID="notification-done">
        <Lead kind="done" />
        <View style={styles.content}>
          <Segments segments={taskDoneSegments(item)} />
          <Text variant="notifTime" color={cabinet.notifMuted}>
            Щойно
          </Text>
          {done.phase === "undo" ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={spacing.md}
              testID="notification-undo"
              onPress={() => void feed.undoTask(item)}
              style={styles.undo}
            >
              <Text variant="notifButton" color={cabinet.link} style={styles.underline}>
                Скасувати
              </Text>
            </Pressable>
          ) : null}
        </View>
        <View style={styles.dot} />
      </View>
    );
  }

  function open(href: string) {
    feed.markRead(item);
    onOpen(href);
  }

  function onAction(action: NotificationAction) {
    if (action.action === "complete_task") void feed.completeTask(item);
    else open(action.href ?? item.href);
  }

  return (
    <Pressable feedback="none"
      accessibilityRole="button"
      testID={`notification-${item.type}`}
      onPress={() => open(item.href)}
      style={({ pressed }) => [
        styles.row,
        !item.isRead && styles.unread,
        pressed && styles.pressed,
      ]}
    >
      <Lead kind={item.icon} letter={item.iconLetter} />
      <View style={styles.content}>
        <Segments segments={item.segments} />
        <Text variant="notifTime" color={cabinet.notifMuted}>
          {formatNotificationTime(item.updatedAt || item.createdAt)}
        </Text>
        {item.actions.length ? (
          <View style={styles.actions}>
            {item.actions.map((action) => {
              const primary = action.variant === "primary";
              const disabled = action.action === "complete_task" && !item.taskId;
              return (
                <Pressable feedback="none"
                  key={action.label}
                  accessibilityRole="button"
                  disabled={disabled}
                  onPress={() => onAction(action)}
                  style={({ pressed }) => [
                    styles.button,
                    primary ? styles.primary : styles.secondary,
                    pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
                    disabled && styles.disabled,
                  ]}
                >
                  <Text variant="notifButton" color={primary ? brand.lime : cabinet.text}>
                    {action.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
      <View style={[styles.dot, !item.isRead && styles.dotUnread]} />
    </Pressable>
  );
}

/** Скелетон-рядок, поки вантажиться перша сторінка. */
export function NotificationSkeletonRow() {
  return (
    <View style={styles.row}>
      <View style={[styles.skeleton, styles.lead]} />
      <View style={styles.content}>
        <View style={[styles.skeleton, styles.skeletonLine]} />
        <View style={[styles.skeleton, styles.skeletonShort]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
    paddingHorizontal: spacing.x3,
    paddingVertical: spacing.lx,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: cabinet.notifLine,
    backgroundColor: cabinet.surface,
  },
  unread: {
    backgroundColor: cabinet.notifUnread,
  },
  pressed: {
    backgroundColor: cabinet.notifPressed,
  },
  lead: {
    width: LEAD,
    height: LEAD,
    borderRadius: LEAD / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  button: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.x3,
    borderWidth: 1,
  },
  primary: {
    backgroundColor: brand.ink,
    borderColor: brand.ink,
  },
  primaryPressed: {
    backgroundColor: cabinet.inkPressed,
  },
  secondary: {
    backgroundColor: cabinet.surface,
    borderColor: cabinet.line,
  },
  secondaryPressed: {
    backgroundColor: cabinet.surfaceMuted,
  },
  disabled: {
    opacity: 0.6,
  },
  undo: {
    alignSelf: "flex-start",
    marginTop: spacing.xxs,
  },
  underline: {
    textDecorationLine: "underline",
  },
  dot: {
    width: DOT,
    height: DOT,
    marginTop: spacing.xs,
    borderRadius: DOT / 2,
  },
  dotUnread: {
    backgroundColor: brand.olive,
  },
  skeleton: {
    backgroundColor: cabinet.notifSkeleton,
    borderRadius: radii.sm,
  },
  skeletonLine: {
    width: "85%",
    height: spacing.lg,
    marginTop: spacing.xs,
  },
  skeletonShort: {
    width: "40%",
    height: spacing.ml,
  },
});
