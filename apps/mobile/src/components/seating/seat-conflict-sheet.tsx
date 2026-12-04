// Конфлікт посадки (.seat-conflict-sheet вебу, ≤767px — шторка): ланцюжок не вміщається
// за стіл. Варіанти: посадити без ланцюжка, не садити, посадити всіх, звільнивши когось
// із цього стола (вибір групи — вкладений список).
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { conflictSwapUnits, seatsWord, type PlanFlatGuest, type PlanTable, type SeatConflict } from "@/lib/seating-plan";
import { detectUaNameGender, uaNameAccusative, uaNameGenitive, uaNameInstrumental } from "@/lib/ua-name-case";
import { spacing } from "@/theme";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Sheet } from "@/ui/sheet";

type Choice = "" | "without" | "skip" | "swap";

type Props = {
  conflict: SeatConflict | null;
  tables: PlanTable[];
  guestMap: Map<string, PlanFlatGuest>;
  matesOf: (key: string) => string[];
  guestName: (key: string) => string;
  onClose: () => void;
  onPlaceWithout: (conflict: SeatConflict) => void;
  onPlaceFreeing: (conflict: SeatConflict, unit: string[]) => void;
};

export function SeatConflictSheet({
  conflict,
  tables,
  guestMap,
  matesOf,
  guestName,
  onClose,
  onPlaceWithout,
  onPlaceFreeing,
}: Props) {
  // Поки шторка закривається, показуємо останній конфлікт; новий конфлікт — з чистим вибором
  // (на мобілці вебу нічого не обрано).
  const [shown, setShown] = useState(conflict);
  const [choice, setChoice] = useState<Choice>("");
  const [swapIdx, setSwapIdx] = useState(0);
  if (conflict && conflict !== shown) {
    setShown(conflict);
    setChoice("");
    setSwapIdx(0);
  }

  const view = shown ? describe(shown, tables, guestMap, matesOf) : null;
  const unitIdx = view ? Math.min(swapIdx, view.swapUnits.length - 1) : 0;

  function save() {
    if (!shown || !view) return;
    if (choice === "without") onPlaceWithout(shown);
    else if (choice === "swap" && view.swapUnits.length > 0) onPlaceFreeing(shown, view.swapUnits[unitIdx]);
    else onClose();
  }

  return (
    <Sheet
      open={Boolean(conflict && view)}
      onClose={onClose}
      scrollable
      testID="seat-conflict-sheet"
      footer={<SheetActions saving={false} saveDisabled={!choice} testID="conflict" onCancel={onClose} onSave={save} />}
    >
      {/* Заголовок — у вмісті: висоту шторки за вмістом gorhom рахує без закріпленої шапки,
          а тут вона в кілька рядків. */}
      {view ? <SheetHead title={view.title} onClose={onClose} /> : null}
      {view ? (
        <View style={styles.options}>
          <RadioGroup label="Конфлікт розсадки">
            <RadioOption selected={choice === "without"} onSelect={() => setChoice("without")} testID="conflict-without">
              {view.withoutLabel}
            </RadioOption>
            <RadioOption selected={choice === "skip"} onSelect={() => setChoice("skip")} testID="conflict-skip">
              Не садимо їх за цей стіл
            </RadioOption>
            {view.swapUnits.length > 0 ? (
              <RadioOption selected={choice === "swap"} onSelect={() => setChoice("swap")} testID="conflict-swap">
                {view.swapLabel}
              </RadioOption>
            ) : null}
          </RadioGroup>
          {choice === "swap" ? (
            <View style={styles.units}>
              <RadioGroup label="Кого пересадити в непосаджені">
                {view.swapUnits.map((unit, i) => (
                  <RadioOption key={unit.join("|")} selected={unitIdx === i} onSelect={() => setSwapIdx(i)}>
                    {unit.map(guestName).join(" і ")}
                  </RadioOption>
                ))}
              </RadioGroup>
            </View>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

/** Тексти шторки (заголовок і варіанти — як у вебі) і групи, яких можна пересадити. */
function describe(
  conflict: SeatConflict,
  tables: PlanTable[],
  guestMap: Map<string, PlanFlatGuest>,
  matesOf: (key: string) => string[],
) {
  const guest = guestMap.get(conflict.guestKey);
  const mates = conflict.mateKeys.map((k) => guestMap.get(k)).filter((g): g is PlanFlatGuest => Boolean(g));
  const table = tables.find((t) => t.id === conflict.tableId);
  if (!guest || mates.length === 0 || !table) return null;
  const firstName = guest.name.trim().split(/\s+/)[0] ?? "";
  const linkedWord = detectUaNameGender(firstName) === "feminine" ? "зв’язана" : "зв’язаний";
  const tableNo = table.label.replace(/^стіл\s*/i, "") || table.label;
  return {
    title:
      `${guest.name} ${linkedWord} з ${mates.map((m) => uaNameInstrumental(m.name)).join(" і ")}. ` +
      `А за столом ${tableNo} лише ${conflict.available} ${seatsWord(conflict.available)}. Що робимо?`,
    withoutLabel: `Садимо ${uaNameAccusative(firstName)} без ${mates.map((m) => uaNameGenitive(m.name)).join(" і ")} за ${table.label}`,
    swapLabel: `${mates.length === 1 ? "Садимо обох" : "Садимо всіх"}, але пересаджуємо когось іншого з цього стола в непосаджені`,
    swapUnits: conflictSwapUnits(conflict, tables, matesOf),
  };
}

const styles = StyleSheet.create({
  options: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  units: {
    paddingLeft: spacing.xl,
  },
});
