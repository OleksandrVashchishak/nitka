// «За столом N більше немає місця» (seating-full-table-modal.tsx, на мобілці вебу — шторка):
// гостя кинули на повний стіл. Посадити замість когось (вибір — вкладений список) або не садити.
// На мобілці вебу нічого не обрано наперед.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { SheetActions, SheetHead } from "@/components/vendors/sheet-parts";
import { detectUaNameGender, uaFullNameAccusative } from "@/lib/ua-name-case";
import { spacing } from "@/theme";
import { RadioGroup, RadioOption } from "@/ui/radio";
import { Sheet } from "@/ui/sheet";

export type FullTableView = {
  tableNo: string;
  guestName: string;
  /** Хто сидить за столом — кандидати на «замість». */
  occupants: { key: string; name: string }[];
};

type Choice = "replace" | "skip" | null;

type Props = {
  view: FullTableView | null;
  onClose: () => void;
  /** Посадити гостя замість `occupantKey`. */
  onReplace: (occupantKey: string) => void;
};

export function FullTableSheet({ view, onClose, onReplace }: Props) {
  const [shown, setShown] = useState(view);
  const [choice, setChoice] = useState<Choice>(null);
  const [occupantKey, setOccupantKey] = useState<string | null>(null);
  if (view && view !== shown) {
    setShown(view);
    setChoice(null);
    setOccupantKey(null);
  }

  const firstName = shown?.guestName.trim().split(/\s+/)[0] ?? "";
  const pronoun = detectUaNameGender(firstName) === "feminine" ? "її" : "його";
  const canSave = choice === "skip" || (choice === "replace" && occupantKey !== null);

  function save() {
    if (choice === "skip") onClose();
    else if (occupantKey) onReplace(occupantKey);
  }

  return (
    <Sheet
      open={view !== null}
      onClose={onClose}
      scrollable
      testID="seat-full-table"
      footer={<SheetActions saving={false} saveDisabled={!canSave} testID="full-table" onCancel={onClose} onSave={save} />}
    >
      {shown ? (
        <>
          <SheetHead title={`За столом ${shown.tableNo} більше немає місця. Що робимо?`} onClose={onClose} />
          <View style={styles.options}>
            <RadioGroup label="Повний стіл">
              <RadioOption selected={choice === "replace"} onSelect={() => setChoice("replace")} testID="full-table-replace">
                {`Садимо ${uaFullNameAccusative(shown.guestName)} замість когось`}
              </RadioOption>
            </RadioGroup>
            {choice === "replace" ? (
              <View style={styles.nested}>
                <RadioGroup label="Замість кого">
                  {shown.occupants.map((o) => (
                    <RadioOption
                      key={o.key}
                      selected={occupantKey === o.key}
                      onSelect={() => setOccupantKey(o.key)}
                      testID={`full-table-occupant-${o.key}`}
                    >
                      {o.name}
                    </RadioOption>
                  ))}
                </RadioGroup>
              </View>
            ) : null}
            <RadioGroup>
              <RadioOption selected={choice === "skip"} onSelect={() => setChoice("skip")} testID="full-table-skip">
                {`Не садимо ${pronoun} за цей стіл`}
              </RadioOption>
            </RadioGroup>
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  nested: {
    paddingLeft: spacing.xl,
  },
});
