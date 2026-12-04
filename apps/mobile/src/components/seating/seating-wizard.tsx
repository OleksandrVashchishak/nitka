// Візард розсадки — порт seating-wizard.tsx (мобільний вигляд ≤640px: без шапки з лого,
// рожеве сяйво згори, степер, заголовок по центру, білий низ із кнопками).
// Крок 1 «Столи» → крок 2 «Гості» → «Розсадити автоматично» віддає чернетку екрану.
// Список гостей і ланцюжки — тільки flattenSeatingGuests / applyLinkedAssign (@/lib/seating-guests).
import { useCallback, useMemo, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import Animated, { useReducedMotion, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import type { Guest } from "@/lib/guests-api";
import { haptics } from "@/lib/haptics";
import type { SeatingDraftPayload } from "@/lib/seating-api";
import { formatNeedsLong, formatNeedsRound, type SeatingGuestAssign, type SeatingGuestGroup } from "@/lib/seating-draft";
import { applyLinkedAssign, clusterFlags, flattenSeatingGuests, orderDetachedLast, type SeatingFlatGuest } from "@/lib/seating-guests";
import { cabinet, spacing } from "@/theme";
import { duration, easing, shift } from "@/theme/motion";
import { ActionSheet } from "@/ui/action-sheet";
import { Button } from "@/ui/button";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { GuestMenuSheet } from "./guest-menu-sheet";
import {
  assignBadge,
  assignOptions,
  clearGroupAssignments,
  digitsOnly,
  emptyTablesForm,
  fillDefaultAssignments,
  groupId,
  showAssign,
  toTablesDraft,
  type TablesForm,
} from "./seating-wizard-state";
import { AddGroupButton, FormatPicker, GroupRow, SeatingStepper, WizardCard, WizardGuestRow } from "./wizard-parts";

type Step = 1 | 2;

const CONTENT_MAX = 358; // .seat-wiz-body: min(358px, 100% - 32px)
const GLOW = { radius: 272, centerY: 140, opacity: 0.82 }; // radial-gradient(272px 272px at 50% 140px, …)
const FOOTER_BUTTON_MIN = 88;

function stepEntering(reduceMotion: boolean) {
  return () => {
    "worklet";
    const config = { duration: duration.slow, easing: easing.enter };
    return {
      initialValues: { opacity: 0, transform: [{ translateX: reduceMotion ? 0 : shift.base * 2 }] },
      animations: { opacity: withTiming(1, config), transform: [{ translateX: withTiming(0, config) }] },
    };
  };
}

type SeatingWizardProps = {
  guests: Guest[];
  ownerName: string;
  partnerName: string;
  saving: boolean;
  onClose: () => void;
  onComplete: (payload: SeatingDraftPayload) => void;
};

export function SeatingWizard({ guests, ownerName, partnerName, saving, onClose, onComplete }: SeatingWizardProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);

  const [step, setStep] = useState<Step>(1);
  const [tables, setTables] = useState<TablesForm>(emptyTablesForm);
  const [groups, setGroups] = useState<SeatingGuestGroup[]>([]);
  const [storedAssignments, setAssignments] = useState<Record<string, SeatingGuestAssign>>({});
  const [detachedKeys, setDetachedKeys] = useState<Set<string>>(() => new Set());
  const [assignRow, setAssignRow] = useState<SeatingFlatGuest | null>(null);
  const [menuRow, setMenuRow] = useState<SeatingFlatGuest | null>(null);

  const flatGuests = useMemo(() => flattenSeatingGuests(guests), [guests]);
  const namedGroups = useMemo(() => groups.filter((group) => group.name.trim()), [groups]);
  const shownGuests = useMemo(() => orderDetachedLast(flatGuests, detachedKeys), [flatGuests, detachedKeys]);

  // Гостям без призначення — початкове (дитина за дитячий стіл): обчислюємо, а не пишемо в стан ефектом.
  const assignments = useMemo(
    () => fillDefaultAssignments(storedAssignments, flatGuests, tables.hasKidsTable),
    [storedAssignments, flatGuests, tables.hasKidsTable],
  );

  function patchTables(patch: Partial<TablesForm>) {
    setTables((prev) => ({ ...prev, ...patch }));
  }

  function goTo(next: Step) {
    setStep(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  function finish() {
    if (saving) return;
    haptics.success();
    onComplete({
      tables: toTablesDraft(tables),
      guests: { groups, assignments, detachedKeys: Array.from(detachedKeys) },
    });
  }

  function removeGroup(id: string) {
    setGroups((prev) => prev.filter((group) => group.id !== id));
    setAssignments(clearGroupAssignments(assignments, id));
  }

  const openAssign = useCallback((row: SeatingFlatGuest) => setAssignRow(row), []);
  const openMenu = useCallback((row: SeatingFlatGuest) => setMenuRow(row), []);

  const menuLinkedName =
    menuRow?.linkedTo && !detachedKeys.has(menuRow.key) ? (flatGuests.find((g) => g.key === menuRow.linkedTo)?.name ?? null) : null;

  const contentWidth = Math.min(CONTENT_MAX, width - spacing.x5);
  const showRound = formatNeedsRound(tables.format);
  const showLong = formatNeedsLong(tables.format);

  return (
    <View style={styles.root}>
      <Svg
        width={GLOW.radius * 2}
        height={GLOW.radius * 2}
        style={[styles.glow, { left: width / 2 - GLOW.radius, top: GLOW.centerY - GLOW.radius }]}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="seat-wiz-glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={cabinet.seatGlow} stopOpacity={GLOW.opacity} />
            <Stop offset="1" stopColor={cabinet.seatGlow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={GLOW.radius} cy={GLOW.radius} r={GLOW.radius} fill="url(#seat-wiz-glow)" />
      </Svg>

      <KeyboardAwareScrollView
        ref={scrollRef}
        testID="seat-wiz-scroll"
        contentContainerStyle={[styles.body, { width: contentWidth }]}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        <SeatingStepper step={step} />
        <Text variant="seatTitle" accessibilityRole="header" style={styles.title}>
          {step === 1 ? "Які столи у вас будуть?" : "Погрупуйте гостей для розсадки"}
        </Text>

        <Animated.View key={step} entering={stepEntering(reduceMotion)} style={styles.stack} testID={`seat-wiz-step-${step}`}>
          {step === 1 ? (
            <>
              <WizardCard>
                <Text variant="labelM" style={styles.question}>
                  Чи буде президіум (головний стіл для наречених)?
                </Text>
                <RadioGroup>
                  <RadioOption testID="seat-presidium-yes" selected={tables.hasPresidium} onSelect={() => patchTables({ hasPresidium: true })}>
                    Так, буде президіум
                  </RadioOption>
                  <RadioOption testID="seat-presidium-no" selected={!tables.hasPresidium} onSelect={() => patchTables({ hasPresidium: false })}>
                    Ні, без окремого президіуму
                  </RadioOption>
                </RadioGroup>
                {tables.hasPresidium ? (
                  <View style={styles.field}>
                    <NumberField
                      testID="seat-presidium-seats"
                      label="Скільки людей за президіумом?"
                      value={tables.presidiumSeats}
                      onChange={(presidiumSeats) => patchTables({ presidiumSeats })}
                    />
                  </View>
                ) : null}
              </WizardCard>

              <WizardCard title="Оберіть формат">
                <FormatPicker value={tables.format} onChange={(format) => patchTables({ format })} />
              </WizardCard>

              {showRound ? (
                <WizardCard title="Налаштування круглих столів">
                  <View style={styles.fields}>
                    <NumberField
                      testID="seat-round-count"
                      label="Кількість круглих столів"
                      placeholder="Наприклад: 5"
                      value={tables.roundTableCount}
                      onChange={(roundTableCount) => patchTables({ roundTableCount })}
                    />
                    <NumberField
                      testID="seat-round-seats"
                      label="Кількість гостей за круглим столом"
                      placeholder="Наприклад: 10"
                      value={tables.roundSeatsPerTable}
                      onChange={(roundSeatsPerTable) => patchTables({ roundSeatsPerTable })}
                    />
                  </View>
                </WizardCard>
              ) : null}

              {showLong ? (
                <WizardCard title="Налаштування довгих столів">
                  <View style={styles.fields}>
                    <NumberField
                      testID="seat-long-count"
                      label="Кількість довгих столів"
                      placeholder="Наприклад: 4"
                      value={tables.longTableCount}
                      onChange={(longTableCount) => patchTables({ longTableCount })}
                    />
                    <NumberField
                      testID="seat-long-seats"
                      label="Кількість гостей за довгим столом"
                      placeholder="Наприклад: 12"
                      value={tables.longSeatsPerTable}
                      onChange={(longSeatsPerTable) => patchTables({ longSeatsPerTable })}
                    />
                  </View>
                </WizardCard>
              ) : null}

              <WizardCard>
                <Text variant="labelM" style={styles.question}>
                  Чи буде окремий дитячий стіл?
                </Text>
                <RadioGroup>
                  <RadioOption testID="seat-kids-yes" selected={tables.hasKidsTable} onSelect={() => patchTables({ hasKidsTable: true })}>
                    Так, потрібен дитячий стіл
                  </RadioOption>
                  <RadioOption testID="seat-kids-no" selected={!tables.hasKidsTable} onSelect={() => patchTables({ hasKidsTable: false })}>
                    Ні, діти сидітимуть з батьками
                  </RadioOption>
                </RadioGroup>
                {tables.hasKidsTable ? (
                  <>
                    <View style={styles.field}>
                      <NumberField
                        testID="seat-kids-count"
                        label="Кількість дитячих столів"
                        placeholder="Наприклад: 5"
                        value={tables.kidsTableCount}
                        onChange={(kidsTableCount) => patchTables({ kidsTableCount })}
                      />
                    </View>
                    <Text variant="labelM" style={[styles.question, styles.field]}>
                      Круглий чи довгий?
                    </Text>
                    <RadioGroup>
                      <RadioOption testID="seat-kids-round" selected={tables.kidsTableShape === "round"} onSelect={() => patchTables({ kidsTableShape: "round" })}>
                        Круглий
                      </RadioOption>
                      <RadioOption testID="seat-kids-long" selected={tables.kidsTableShape === "long"} onSelect={() => patchTables({ kidsTableShape: "long" })}>
                        Довгий
                      </RadioOption>
                    </RadioGroup>
                  </>
                ) : null}
              </WizardCard>
            </>
          ) : (
            <>
              <WizardCard
                title="Створіть групи гостей"
                lead="Створіть групи гостей (наприклад, друзі, колеги ітд), щоб було зручніше розсаджувати гостей та орієнтуватися в розсадці. Автоматична розсадка посадить усіх по групах."
              >
                {groups.length > 0 ? (
                  <View style={styles.groups}>
                    {groups.map((group, index) => (
                      <GroupRow
                        key={group.id}
                        index={index}
                        name={group.name}
                        onChange={(name) => setGroups((prev) => prev.map((g) => (g.id === group.id ? { ...g, name } : g)))}
                        onRemove={() => removeGroup(group.id)}
                      />
                    ))}
                  </View>
                ) : null}
                <AddGroupButton onPress={() => setGroups((prev) => [...prev, { id: groupId(), name: "" }])} />
              </WizardCard>

              <WizardCard
                title="Гості"
                lead="Додайте гостей в групи. Перегляньте гостей, якщо деякі з них пов’язані, вони будуть посаджені завжди разом. Ви можете їх роз’єднати, натиснувши на 3 крапки і вибравши опцію “Від’єднати”."
              >
                {flatGuests.length === 0 ? (
                  <Text variant="seatLead" color={cabinet.seatMuted}>
                    Список гостей порожній.
                  </Text>
                ) : (
                  <View style={styles.guests}>
                    {shownGuests.map((row, index) => {
                      const linked = Boolean(row.linkedTo) && !detachedKeys.has(row.key);
                      const cluster = clusterFlags(shownGuests, index, (r) => (detachedKeys.has(r.key) ? null : (r.linkedTo ?? r.key)));
                      const value = assignments[row.key] ?? null;
                      return (
                        <WizardGuestRow
                          key={row.key}
                          row={row}
                          cluster={cluster}
                          badge={showAssign(row, linked, assignments) ? assignBadge(value, namedGroups) : null}
                          ownerName={ownerName}
                          partnerName={partnerName}
                          onAssign={openAssign}
                          onMenu={openMenu}
                        />
                      );
                    })}
                  </View>
                )}
              </WizardCard>
            </>
          )}
        </Animated.View>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: spacing.xxl + insets.bottom }]}>
        <View style={styles.footerLeft}>
          <Button tone="ghost" size="m" testID={step === 1 ? "seat-wiz-cancel" : "seat-wiz-back"} onPress={step === 1 ? onClose : () => goTo(1)}>
            {step === 1 ? "Скасувати" : "Назад"}
          </Button>
        </View>
        <View style={styles.flex}>
          {step === 1 ? (
            <Button tone="black" size="m" fullWidth testID="seat-wiz-next" onPress={() => goTo(2)}>
              Далі
            </Button>
          ) : (
            <Button tone="ink" size="m" fullWidth testID="seat-wiz-auto" fitText loading={saving} loadingText="Розсаджуємо…" onPress={finish}>
              Розсадити автоматично
            </Button>
          )}
        </View>
      </View>

      <ActionSheet
        open={assignRow !== null}
        onClose={() => setAssignRow(null)}
        title={assignRow?.name}
        testID="seat-assign"
        items={
          assignRow
            ? assignOptions(namedGroups, tables.hasPresidium, tables.hasKidsTable).map((option) => ({
                key: option.value ?? "none",
                label: option.label,
                active: (assignments[assignRow.key] ?? null) === option.value,
                onPress: () => setAssignments(applyLinkedAssign(assignments, flatGuests, detachedKeys, assignRow.key, option.value)),
              }))
            : []
        }
      />

      <GuestMenuSheet
        guest={menuRow ? { name: menuRow.name, status: menuRow.rsvpStatus, linkedName: menuLinkedName } : null}
        onClose={() => setMenuRow(null)}
        onDetach={() => {
          if (!menuRow) return;
          const key = menuRow.key;
          setDetachedKeys((prev) => new Set(prev).add(key));
        }}
      />
    </View>
  );
}

type NumberFieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  testID?: string;
};

function NumberField({ label, value, placeholder, onChange, testID }: NumberFieldProps) {
  return (
    <TextInput
      testID={testID}
      size="m"
      label={label}
      placeholder={placeholder}
      value={value}
      onChangeText={(text) => onChange(digitsOnly(text))}
      keyboardType="number-pad"
      returnKeyType="done"
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  glow: {
    position: "absolute",
  },
  body: {
    alignSelf: "center",
    paddingTop: spacing.md,
    paddingBottom: spacing.x3,
  },
  title: {
    marginBottom: spacing.xxl,
    textAlign: "center",
  },
  stack: {
    gap: spacing.lg,
  },
  question: {
    marginBottom: spacing.lg,
  },
  field: {
    marginTop: spacing.xl,
  },
  fields: {
    gap: spacing.xl,
  },
  groups: {
    gap: spacing.xxl,
  },
  guests: {
    gap: spacing.xs,
  },
  footer: {
    flexDirection: "row",
    gap: spacing.xl,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    backgroundColor: cabinet.surface,
  },
  footerLeft: {
    minWidth: FOOTER_BUTTON_MIN,
  },
});
