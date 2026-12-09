// Фокус поля у шторці. autoFocus при монтуванні ловить шторку посеред виїзду:
// KeyboardAwareScrollView прокручує поля за межі видимого, і форма виглядає порожньою.
// Тому фокусуємо, коли шторка вже на місці.
import { useEffect, useRef } from "react";
import type { TextInputInstance } from "react-native";

const FOCUS_DELAY_MS = 450;

/** Ref для поля, яке отримає фокус після відкриття шторки (коли `active` стає true). */
export function useSheetFocus(active: boolean) {
  const ref = useRef<TextInputInstance>(null);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => ref.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [active]);
  return ref;
}
