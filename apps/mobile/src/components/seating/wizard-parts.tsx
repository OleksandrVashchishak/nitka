// Частини візарда розсадки (seating-wizard.tsx + styles/seating/wizard.scss ≤640px):
// степер, біла картка, вибір формату столів, рядок групи, рядок гостя з плашкою групи.
import { memo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { ResponsibleAvatar, ResponsibleAvatarDuo } from "@/components/cabinet/responsible-avatar";
import { BabyIcon, ChevronDownIcon, MoreIcon } from "@/icons/list-icons";
import { AddCircleIcon, TrashIcon } from "@/icons/row-icons";
import { SeatingFormatIcon } from "@/icons/seating-icons";
import { PlanStepDoneIcon } from "@/icons/smart-plan-icons";
import { haptics } from "@/lib/haptics";
import type { SeatingFormatId } from "@/lib/seating-draft";
import type { ClusterFlags, SeatingFlatGuest } from "@/lib/seating-guests";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

import type { AssignBadge } from "./seating-wizard-state";

// ───────── Степер (.seat-wiz-stepper на мобілці)

const STEPS = [
  { id: 1, label: "Столи" },
  { id: 2, label: "Гості" },
  { id: 3, label: "Розсадка" },
] as const;

const STEPPER_MAX = 300;
const DOT = 24;
const DOT_IDLE = 23;
const LINE_WIDTH = 40;
const LINE_HEIGHT = 2;
const LINE_TOP = 11;
const LINE_GAP = DOT / 2 + 18; // right: calc(50% + 12px + 18px)

export function SeatingStepper({ step }: { step: 1 | 2 | 3 }) {
  return (
    <View style={styles.stepper} accessibilityLabel="Кроки розсадки">
      {STEPS.map((item, index) => {
        const done = item.id < step;
        const active = item.id === step;
        const on = done || active;
        return (
          <View key={item.id} style={styles.step} accessibilityState={{ selected: active }}>
            {index > 0 ? <View style={[styles.stepLine, on && styles.stepLineOn]} /> : null}
            <View style={[styles.dot, active && styles.dotActive, done && styles.dotDone]}>
              {done ? (
                <PlanStepDoneIcon />
              ) : (
                <Text variant={active ? "step" : "seatStep"} color={active ? cabinet.text : cabinet.seatMuted}>
                  {String(item.id)}
                </Text>
              )}
            </View>
            <Text variant="seatStep" color={on ? cabinet.text : cabinet.seatMuted}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ───────── Картка (.seat-wiz-card)

type WizardCardProps = { title?: string; lead?: string; children: ReactNode };

export function WizardCard({ title, lead, children }: WizardCardProps) {
  return (
    <View style={styles.card}>
      {title ? (
        <Text variant="seatCardTitle" accessibilityRole="header" style={styles.cardTitle}>
          {title}
        </Text>
      ) : null}
      {lead ? (
        <Text variant="seatLead" color={cabinet.seatMuted} style={styles.cardLead}>
          {lead}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

// ───────── Формати столів (.seat-wiz-formats, дві колонки на мобілці)

const FORMATS: { id: SeatingFormatId; label: string }[] = [
  { id: "round", label: "Круглі столи" },
  { id: "long", label: "Довгі столи" },
  { id: "mixed", label: "Довгі + Круглі" },
  { id: "p-shape", label: "П-форма" },
  { id: "t-shape", label: "Т-форма" },
];

const FORMAT_MIN_HEIGHT = 123;
const FORMAT_BORDER = 1.5;
const FORMAT_ICON_MIN = 60;
const FORMAT_ICON_RATIO = 2; // артборд 140×70

export function FormatPicker({ value, onChange }: { value: SeatingFormatId; onChange: (id: SeatingFormatId) => void }) {
  return (
    <View style={styles.formats} accessibilityRole="radiogroup">
      {FORMATS.map((item) => {
        const selected = item.id === value;
        return (
          <Pressable feedback="none"
            key={item.id}
            testID={`seat-format-${item.id}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={item.label}
            style={({ pressed }) => [styles.format, selected && styles.formatSelected, pressed && !selected && styles.formatPressed]}
            onPress={() => {
              if (!selected) haptics.selection();
              onChange(item.id);
            }}
          >
            <View style={styles.formatIcon}>
              <SeatingFormatIcon format={item.id} color={selected ? brand.wine : cabinet.seatFormatInk} />
            </View>
            <Text variant="seatFormat" style={styles.center}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ───────── Група (.seat-wiz-group-row)

type GroupRowProps = {
  index: number;
  name: string;
  onChange: (name: string) => void;
  onRemove: () => void;
};

export function GroupRow({ index, name, onChange, onRemove }: GroupRowProps) {
  return (
    <View style={styles.groupRow}>
      <View style={styles.flex}>
        <TextInput
          testID={`seat-group-${index}`}
          size="m"
          label={`Група ${index + 1}`}
          placeholder="Наприклад: Родина Романа"
          value={name}
          onChangeText={onChange}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
      </View>
      <Pressable feedback="none"
        testID={`seat-group-remove-${index}`}
        accessibilityRole="button"
        accessibilityLabel="Видалити групу"
        hitSlop={spacing.xs}
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        onPress={onRemove}
      >
        <TrashIcon size={22} color={brand.blaze} />
      </Pressable>
    </View>
  );
}

export function AddGroupButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable feedback="none"
      testID="seat-group-add"
      accessibilityRole="button"
      style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
      onPress={onPress}
    >
      <AddCircleIcon size={22} />
      <Text variant="seatAdd">Додати групу</Text>
    </Pressable>
  );
}

// ───────── Гість (.seat-wiz-guest-row на мобілці: імʼя і плашка ліворуч, сторона й ⋮ праворуч)

type GuestRowProps = {
  row: SeatingFlatGuest;
  cluster: ClusterFlags;
  badge: AssignBadge | null;
  ownerName: string;
  partnerName: string;
  onAssign: (row: SeatingFlatGuest) => void;
  onMenu: (row: SeatingFlatGuest) => void;
};

const AVATAR_SLOT = 28;
const ASSIGN_HEIGHT = 20;
const ASSIGN_MIN = 144;
const ASSIGN_LABEL_MAX = 92;
const ASSIGN_CHEVRON_SLOT = 26;
const LINK_BAR = 4;
const ROW_GAP = 4;

export const WizardGuestRow = memo(function WizardGuestRow({ row, cluster, badge, ownerName, partnerName, onAssign, onMenu }: GuestRowProps) {
  return (
    <View
      testID={`seat-guest-${row.key}`}
      style={[
        styles.guestRow,
        cluster.start && !cluster.end && styles.squareBottomLeft,
        cluster.mid && styles.squareTopLeft,
        cluster.mid && !cluster.end && styles.squareBottomLeft,
      ]}
    >
      {cluster.linked ? (
        <View
          style={[
            styles.linkBar,
            cluster.mid && styles.linkBarJoined,
            cluster.start && styles.linkBarStart,
            cluster.end && styles.linkBarEnd,
          ]}
        />
      ) : null}
      <View style={styles.guestMain}>
        <View style={styles.guestName}>
          <Text variant="rowTitle" style={styles.flexShrink}>
            {row.name}
          </Text>
          {row.isChild ? (
            <View accessibilityLabel="Дитина">
              <BabyIcon />
            </View>
          ) : null}
        </View>
        {badge ? <AssignPill badge={badge} name={row.name} onPress={() => onAssign(row)} testID={`seat-assign-${row.key}`} /> : null}
      </View>
      <View style={styles.guestMeta}>
        <View style={styles.avatarSlot}>
          {row.side === "BRIDE" || row.side === "GROOM" ? (
            <ResponsibleAvatar name={row.side === "GROOM" ? partnerName : ownerName} tone={row.side === "GROOM" ? "partner" : "owner"} />
          ) : row.side ? (
            <ResponsibleAvatarDuo ownerName={ownerName} partnerName={partnerName} />
          ) : null}
        </View>
        <Pressable
          testID={`seat-guest-menu-${row.key}`}
          accessibilityRole="button"
          accessibilityLabel={`Дії: ${row.name}`}
          hitSlop={spacing.lg}
          onPress={() => onMenu(row)}
        >
          <MoreIcon size={16} />
        </Pressable>
      </View>
    </View>
  );
}, sameGuestRowProps);

// `cluster` і `badge` батько щоразу збирає заново — порівнюємо їх за значенням, інакше
// memo не відсікає жодного рядка й кожна зміна перемальовує сотні гостей.
function sameGuestRowProps(prev: GuestRowProps, next: GuestRowProps) {
  return (
    prev.row === next.row &&
    prev.ownerName === next.ownerName &&
    prev.partnerName === next.partnerName &&
    prev.onAssign === next.onAssign &&
    prev.onMenu === next.onMenu &&
    sameCluster(prev.cluster, next.cluster) &&
    sameBadge(prev.badge, next.badge)
  );
}

function sameCluster(a: ClusterFlags, b: ClusterFlags) {
  return a.linked === b.linked && a.start === b.start && a.mid === b.mid && a.end === b.end;
}

function sameBadge(a: AssignBadge | null, b: AssignBadge | null) {
  if (a === null || b === null) return a === b;
  return a.kind === b.kind && a.label === b.label && (a.kind === "group" ? a.color : null) === (b.kind === "group" ? b.color : null);
}

type AssignPillProps = { badge: AssignBadge; name: string; onPress: () => void; testID?: string };

function AssignPill({ badge, name, onPress, testID }: AssignPillProps) {
  const filled = badge.kind !== "empty";
  const background =
    badge.kind === "group" ? badge.color : badge.kind === "presidium" ? brand.wine : badge.kind === "kids" ? cabinet.seatKids : cabinet.surface;
  const color = filled ? cabinet.surface : cabinet.text;
  const kids = badge.kind === "kids";

  return (
    <Pressable feedback="none"
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Обрати групу: ${name}`}
      accessibilityValue={{ text: badge.label }}
      hitSlop={spacing.lg}
      onPress={onPress}
      style={({ pressed }) => [
        styles.assign,
        { backgroundColor: background },
        filled ? styles.assignFilled : styles.assignEmpty,
        kids && styles.assignKids,
        pressed && styles.assignPressed,
      ]}
    >
      <Text variant="seatAssign" color={color} numberOfLines={1} style={styles.assignLabel}>
        {badge.label.toUpperCase()}
      </Text>
      {kids ? null : (
        <View style={styles.assignChevron}>
          <ChevronDownIcon size={12} color={color} />
        </View>
      )}
    </Pressable>
  );
}

const ICON_BUTTON = 36;
const FIELD_HEIGHT = 41; // TextInput size="m": кошик по центру поля
const ADD_HEIGHT = 44;
const ADD_PADDING_LEFT = 14;
const PRESSED_OPACITY = 0.85;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
  center: { textAlign: "center" },
  pressed: { backgroundColor: cabinet.pressOverlay },
  stepper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "center",
    width: "100%",
    maxWidth: STEPPER_MAX,
    marginBottom: spacing.xxl,
  },
  step: {
    flex: 1,
    alignItems: "center",
    gap: spacing.md,
  },
  stepLine: {
    position: "absolute",
    top: LINE_TOP,
    right: "50%",
    width: LINE_WIDTH,
    height: LINE_HEIGHT,
    transform: [{ translateX: -LINE_GAP }],
    backgroundColor: cabinet.seatStepLine,
  },
  stepLineOn: { backgroundColor: cabinet.seatStepLineOn },
  dot: {
    width: DOT_IDLE,
    height: DOT_IDLE,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: cabinet.seatStepLine,
    backgroundColor: cabinet.surface,
  },
  dotActive: {
    width: DOT,
    height: DOT,
    borderWidth: 0,
    backgroundColor: cabinet.seatLimeDot,
  },
  dotDone: {
    width: DOT,
    height: DOT,
    borderWidth: 0,
    backgroundColor: cabinet.seatStepDone,
  },
  card: {
    padding: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: cabinet.surface,
  },
  cardTitle: { marginBottom: spacing.lg },
  cardLead: { marginBottom: spacing.xl },
  formats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.lg,
  },
  format: {
    flexBasis: "45%",
    flexGrow: 1,
    minHeight: FORMAT_MIN_HEIGHT,
    alignItems: "center",
    gap: spacing.lg,
    padding: spacing.lg,
    borderWidth: FORMAT_BORDER,
    borderColor: cabinet.line,
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  formatSelected: {
    borderColor: brand.wine,
    backgroundColor: brand.lime,
  },
  formatPressed: { backgroundColor: cabinet.surfaceMuted },
  formatIcon: {
    width: "100%",
    minHeight: FORMAT_ICON_MIN,
    aspectRatio: FORMAT_ICON_RATIO,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: radii.sm,
    backgroundColor: cabinet.seatFormatIcon,
  },
  groupRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.md,
  },
  iconButton: {
    width: ICON_BUTTON,
    height: ICON_BUTTON,
    marginBottom: (FIELD_HEIGHT - ICON_BUTTON) / 2,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.md,
    height: ADD_HEIGHT,
    marginTop: spacing.xl,
    paddingLeft: ADD_PADDING_LEFT,
    paddingRight: spacing.xxl,
    borderRadius: ADD_HEIGHT / 2,
    backgroundColor: cabinet.seatLimeDot,
  },
  addButtonPressed: { backgroundColor: cabinet.limePressed },
  guestRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.xs,
    backgroundColor: cabinet.seatGuestRow,
  },
  squareTopLeft: { borderTopLeftRadius: 0 },
  squareBottomLeft: { borderBottomLeftRadius: 0 },
  linkBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: LINK_BAR,
    backgroundColor: cabinet.seatLinked,
  },
  // Смуга тягнеться через проміжок між рядками ланцюжка (.is-cluster-mid::before)
  linkBarJoined: { top: -ROW_GAP },
  linkBarStart: { borderTopLeftRadius: radii.xs },
  linkBarEnd: { borderBottomLeftRadius: radii.xs },
  guestMain: {
    flex: 1,
    minWidth: 0,
    gap: spacing.md,
  },
  guestName: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  guestMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatarSlot: {
    minWidth: AVATAR_SLOT,
    alignItems: "center",
  },
  assign: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    height: ASSIGN_HEIGHT,
    paddingLeft: spacing.md,
    paddingRight: ASSIGN_CHEVRON_SLOT,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  assignEmpty: {
    minWidth: ASSIGN_MIN,
    borderColor: cabinet.line,
  },
  assignFilled: { borderColor: "transparent" },
  assignKids: { paddingRight: spacing.md },
  assignPressed: { opacity: PRESSED_OPACITY },
  assignLabel: { maxWidth: ASSIGN_LABEL_MAX },
  assignChevron: {
    position: "absolute",
    right: spacing.md,
  },
});
