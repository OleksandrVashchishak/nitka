// Дрібні частини онбордингу реєстрації (register-form.tsx, мобільний вигляд):
// степер, чіп варіанта, поле міста з підказками (city-autocomplete.tsx + filterUaCities).
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { SearchIcon } from "@/icons/list-icons";
import { haptics } from "@/lib/haptics";
import { filterUaCities } from "@/lib/ua-cities";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { STEPS } from "./onboarding";
import { Stepper } from "@/ui/stepper";

const ONBOARDING_STEPS = STEPS.map((item) => ({ id: String(item.n), label: item.label }));

const CHIP_HEIGHT = 36;
const UNDECIDED_HEIGHT = 46;
const CITY_SUGGESTIONS = 10;

export function OnboardingStepper({ step }: { step: number }) {
  return (
    <View style={styles.stepperWrap}>
      <Stepper steps={ONBOARDING_STEPS} active={String(step)} accessibilityLabel="Кроки реєстрації" />
    </View>
  );
}

/** Помилка під полем без власного hint (дата, місто, кількість гостей). */
export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Text variant="small" color={cabinet.error} style={styles.fieldError} accessibilityLiveRegion="polite">
      {message}
    </Text>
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
      feedback="scale"
      style={[styles.chip, selected && styles.selected]}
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
            <Pressable feedback="none"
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
        feedback="scale"
        style={[styles.undecided, undecided && styles.selected]}
      >
        <Text color={cabinet.text}>Ще не знаємо</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stepperWrap: { alignSelf: "stretch" },
  fieldError: { marginTop: spacing.sm },
  chip: {
    height: CHIP_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
    borderRadius: radii.x4,
    backgroundColor: cabinet.surface,
  },
  // Обраний — лаймовий, як у ChoiceChips кабінету
  selected: {
    backgroundColor: brand.lime,
  },
  city: {
    gap: spacing.md,
  },
  suggestions: {
    paddingVertical: spacing.xs,
    borderRadius: radii.xl,
    boxShadow: cabinet.planCardShadow,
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
    borderRadius: radii.x4,
    backgroundColor: cabinet.surface,
  },
});
