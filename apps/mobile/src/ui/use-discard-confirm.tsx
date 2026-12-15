// Закриття заповненої форми-шторки питає «Скасувати зміни?» (QA-BUGS №32): на Android
// друга «Назад» інакше мовчки викидала введене. Так само для ✕, «Скасувати» і тапу по фону;
// свайп шторки, поки є зміни, вимкнено (`Sheet preventDismiss`) — як модалки iOS з правками.
import { useCallback, useState } from "react";
import { Keyboard } from "react-native";

import { ConfirmSheet } from "@/ui/confirm-sheet";
import { isFormDirty } from "@/ui/form-dirty";

export function useDiscardConfirm<T>(open: boolean, value: T, onClose: () => void) {
  // Знімок значень на момент відкриття (оновлення стану під час рендеру при зміні open).
  const [snapshot, setSnapshot] = useState<{ value: T } | null>(() => (open ? { value } : null));
  const [prevOpen, setPrevOpen] = useState(open);
  const [asking, setAsking] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setSnapshot(open ? { value } : null);
    if (!open) setAsking(false);
  }

  const dirty = open && snapshot !== null && isFormDirty(snapshot.value, value);

  const requestClose = useCallback(() => {
    if (!dirty) {
      onClose();
      return;
    }
    Keyboard.dismiss();
    setAsking(true);
  }, [dirty, onClose]);

  const discardConfirm = (
    <ConfirmSheet
      open={asking}
      title="Скасувати зміни?"
      description="Введене у формі не збережеться."
      confirmLabel="Так, скасувати"
      cancelLabel="Продовжити редагування"
      onClose={() => setAsking(false)}
      onConfirm={() => {
        setAsking(false);
        onClose();
      }}
    />
  );

  return { dirty, requestClose, discardConfirm };
}
