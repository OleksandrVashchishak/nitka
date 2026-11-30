// Дрібні частини онбордингу реєстрації (register-form.tsx, мобільний вигляд):
// степер, чіп варіанта, поле міста з підказками (city-autocomplete.tsx + filterUaCities).
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { StepCheckIcon } from "@/icons/auth-icons";
import { SearchIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { filterUaCities } from "@/lib/ua-cities";
import { brand, cabinet, radii, spacing } from "@/theme";
import { scale } from "@/theme/motion";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { STEPS } from "./onboarding";

const STEP_CIRCLE = 23;
const CHIP_HEIGHT = 36;
const UNDECIDED_HEIGHT = 46;
const CITY_SUGGESTIONS = 10;

export function OnboardingStepper({ step }: { step: number }) {
  return (
    <View style={styles.stepper}>
      {STEPS.map((item) => {
        const active = item.n === step;
        const done = item.n < step;
        return (
          <View key={item.n} style={styles.step} accessibilityState={{ selected: active }}>
            <View style={[styles.circle, done ? styles.circleDone : active ? styles.circleActive : styles.circleIdle]}>
              {done ? (
                <StepCheckIcon color={brand.lime} />
              ) : (
                <Text variant="step" color={active ? brand.wine : cabinet.stepInactive}>
                  {String(item.n)}
                </Text>
              )}
            </View>
            <Text variant="step" color={done || active ? cabinet.textStrong : cabinet.stepInactive}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

type ChipProps = { selected: boolean; onPress: () => void; children: string; testID?: string };

/** Чіп варіанта (Chip у register-form.tsx): обраний — лаймовий з винною рамкою. */
export function OnboardingChip({ selected, onPress, children, testID }: ChipProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        if (!selected) haptics.selection();
        onPress();
      }}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text color={cabinet.text}>{children}</Text>
    </Pressable>
  );
}

type CityFieldProps = {
  city: string;
  undecided: boolean;
  onCityChange: (city: string) => void;
  onToggleUndecided: () => void;
};

/**
 * «У якому місті буде ваше весілля?»: поле з підказками міст України + «Ще не знаємо».
 * У вебі підказки — плаваючий список під полем; тут — список у потоці під полем
 * (поверх клавіатури плаваючий список незручний).
 */
export function CityField({ city, undecided, onCityChange, onToggleUndecided }: CityFieldProps) {
  const [focused, setFocused] = useState(false);
  const suggestions = focused && !undecided ? filterUaCities(city, CITY_SUGGESTIONS) : [];

  return (
    <View style={styles.city}>
      <View>
        <TextInput
          testID="register-city"
          size="l"
          shape="pill"
          placeholder="Введіть місто"
          value={undecided ? "" : city}
          editable={!undecided}
          onChangeText={onCityChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoComplete="off"
          autoCorrect={false}
          textContentType="addressCity"
          returnKeyType="done"
          startAdornment={<SearchIcon color={cabinet.hint} />}
        />
      </View>

      {suggestions.length > 0 ? (
        <View style={styles.suggestions} accessibilityRole="list">
          {suggestions.map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}
              onPress={() => {
                onCityChange(item);
                setFocused(false);
              }}
            >
              <Text>{item}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <Pressable
        testID="register-city-undecided"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: undecided }}
        onPress={() => {
          haptics.selection();
          onToggleUndecided();
        }}
        style={({ pressed }) => [styles.undecided, undecided && styles.selected, pressed && styles.pressed]}
      >
        <Text color={cabinet.text}>Ще не знаємо</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xl,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.ml,
  },
  circle: {
    width: STEP_CIRCLE,
    height: STEP_CIRCLE,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  circleDone: {
    backgroundColor: brand.wine,
  },
  circleActive: {
    borderWidth: 1,
    borderColor: brand.wine,
    backgroundColor: cabinet.cream,
  },
  circleIdle: {
    borderWidth: 1,
    borderColor: cabinet.stepInactive,
  },
  chip: {
    height: CHIP_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.x4,
    backgroundColor: cabinet.cream,
  },
  selected: {
    borderColor: brand.wine,
    backgroundColor: brand.lime,
  },
  pressed: {
    transform: [{ scale: scale.press }],
  },
  city: {
    gap: spacing.md,
  },
  suggestions: {
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: cabinet.suggestBorder,
    borderRadius: radii.xl,
    backgroundColor: cabinet.surface,
    overflow: "hidden",
  },
  suggestion: {
    paddingVertical: spacing.ml,
    paddingHorizontal: spacing.xl,
  },
  suggestionPressed: {
    backgroundColor: cabinet.suggestPressed,
  },
  undecided: {
    height: UNDECIDED_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xxl,
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.x4,
    backgroundColor: cabinet.cream,
  },
});
