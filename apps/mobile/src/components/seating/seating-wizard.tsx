// Візард розсадки — порт seating-wizard.tsx (мобільний вигляд ≤640px: без шапки з лого,
// рожеве сяйво згори, степер, заголовок по центру, білий низ із кнопками).
// Крок 1 «Столи» → крок 2 «Гості» → «Розсадити автоматично» віддає чернетку екрану.
// Групи й гості (крок 2) — GroupsEditor, спільний із «Редагувати групи».
import { useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import Animated, { useReducedMotion, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import type { Guest } from "@/lib/guests-api";
import { haptics } from "@/lib/haptics";
import type { SeatingDraftPayload } from "@/lib/seating-api";
import { formatNeedsLong, formatNeedsRound, type SeatingGuestAssign, type SeatingGuestGroup } from "@/lib/seating-draft";
import { flattenSeatingGuests } from "@/lib/seating-guests";
import { cabinet, spacing } from "@/theme";
import { duration, easing, keepFade, shift, spring } from "@/theme/motion";
import { Button } from "@/ui/button";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { useContentWidth } from "@/ui/content-column";

import { GroupsEditor } from "./groups-editor";
import { digitsOnly, emptyTablesForm, fillDefaultAssignments, toTablesDraft, type TablesForm } from "./seating-wizard-state";
import { FormatPicker, SeatingStepper, WizardCard } from "./wizard-parts";

type Step = 1 | 2;

const CONTENT_MAX = 358; // .seat-wiz-body: min(358px, 100% - 32px)
const GLOW = { radius: 272, centerY: 140, opacity: 0.82 }; // radial-gradient(272px 272px at 50% 140px, …)
const FOOTER_BUTTON_MIN = 88;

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
  const width = useContentWidth();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);

  const [step, setStep] = useState<Step>(1);
  const [tables, setTables] = useState<TablesForm>(emptyTablesForm);
  const [groups, setGroups] = useState<SeatingGuestGroup[]>([]);
  const [storedAssignments, setAssignments] = useState<Record<string, SeatingGuestAssign>>({});
  const [detachedKeys, setDetachedKeys] = useState<Set<string>>(() => new Set());

  const flatGuests = useMemo(() => flattenSeatingGuests(guests), [guests]);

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
            <GroupsEditor
              flatGuests={flatGuests}
              groups={groups}
              onGroupsChange={setGroups}
              assignments={assignments}
              onAssignmentsChange={setAssignments}
              detachedKeys={detachedKeys}
              onDetach={(key) => setDetachedKeys((prev) => new Set(prev).add(key))}
              hasPresidium={tables.hasPresidium}
              hasKidsTable={tables.hasKidsTable}
              ownerName={ownerName}
              partnerName={partnerName}
              groupsLead="Створіть групи гостей (наприклад, друзі, колеги ітд), щоб було зручніше розсаджувати гостей та орієнтуватися в розсадці. Автоматична розсадка посадить усіх по групах."
            />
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
            <Button tone="ink" size="m" fullWidth testID="seat-wiz-auto" loading={saving} loadingText="Розсаджуємо…" onPress={finish}>
              Розсадити автоматично
            </Button>
          )}
        </View>
      </View>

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
