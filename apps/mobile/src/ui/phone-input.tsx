// Порт apps/web/src/components/ui/phone-input.tsx: поле показує маску
// «+38 (0XX) XXX-XX-XX», назовні віддає компактне «+380…». Маска й обробка
// введення — спільні з вебом (`@/lib/phone-mask`).
import { useRef } from "react";

import { applyUaPhoneInput, formatUaPhoneMask } from "@/lib/phone-mask";
import { TextInput, type TextInputProps } from "@/ui/text-input";

export type PhoneInputProps = Omit<TextInputProps, "value" | "onChange" | "onChangeText" | "keyboardType"> & {
  value: string;
  onChange: (value: string) => void;
};

export function PhoneInput({ value, onChange, placeholder = "+38 (0__) ___-__-__", ...rest }: PhoneInputProps) {
  const caret = useRef<number | null>(null);
  return (
    <TextInput
      {...rest}
      value={formatUaPhoneMask(value)}
      placeholder={placeholder}
      keyboardType="phone-pad"
      autoComplete="tel"
      textContentType="telephoneNumber"
      onSelectionChange={(event) => {
        caret.current = event.nativeEvent.selection.end;
      }}
      onChangeText={(text) => {
        const next = applyUaPhoneInput({ prevValue: value, inputValue: text, caret: caret.current ?? text.length });
        onChange(next.value);
      }}
    />
  );
}
