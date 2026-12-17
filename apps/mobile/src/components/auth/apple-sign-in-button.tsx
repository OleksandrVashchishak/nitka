// Кнопка «Продовжити з Apple» — системна AppleAuthenticationButton (вимога Apple HIG:
// власний вигляд кнопки Apple не малюємо). Висота й радіус — як у нашої Button.
import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { StyleSheet } from "react-native";

import { appleSignInAvailable } from "@/lib/apple-sign-in";

// Як Button: size="l" — 56, size="m" — 46.
const HEIGHTS = { m: 46, l: 56 } as const;

type Props = {
  size?: keyof typeof HEIGHTS;
  disabled?: boolean;
  onPress: () => void;
};

/** Нічого не рендерить, якщо Apple-вхід недоступний (Android, не налаштовано). */
export function AppleSignInButton({ size = "l", disabled, onPress }: Props) {
  const height = HEIGHTS[size];
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    void appleSignInAvailable().then((value) => {
      if (alive) setAvailable(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      testID="apple-sign-in"
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={height / 2}
      style={[styles.button, { height }, disabled && styles.disabled]}
      onPress={() => {
        if (!disabled) onPress();
      }}
    />
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: "stretch" },
  disabled: { opacity: 0.5 },
});
