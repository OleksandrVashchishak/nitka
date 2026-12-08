// Частини екранів «Підтримка» й «Відгуки» (крок 2.9): каркас з карткою форми
// (.cabinet-support-card), поля «Ім'я» / «Email», оцінка 1–10 (.cabinet-feedback-rating),
// помилка під кнопкою (.cabinet-support-error).
import { useEffect, useRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
  type KeyboardAwareScrollViewRef,
} from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { BackTitle } from "@/components/cabinet/page-header";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Field } from "@/ui/field";
import { PageLoader } from "@/ui/page-loader";
import { ScreenGlow } from "@/ui/screen-glow";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

import { LIMITS, RATINGS, toggleRating } from "./contact-form";

/** .cabinet-feedback-rating__item на мобілці */
const RATING_HEIGHT = 44;
const RATING_GAP = 9;

type ShellProps = {
  title: string;
  testID: string;
  loading: boolean;
  children: ReactNode;
  /** Закріплений низ (кнопки «Скасувати» / «Надіслати» у Відгуках): їде над клавіатурою */
  footer?: ReactNode;
  /** Висота закріпленого низу: поле у фокусі не ховається під ним */
  keyboardGap?: number;
  /** Помилка під формою (.cabinet-support-error); з'явилась — прокручуємо до неї, інакше її не видно */
  error: string | null;
};

export function ContactShell({ title, testID, loading, children, footer, keyboardGap = 0, error }: ShellProps) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<KeyboardAwareScrollViewRef>(null);
  useEffect(() => {
    if (error) scrollRef.current?.scrollToEnd({ animated: true });
  }, [error]);
  return (
    <SafeAreaView edges={footer ? ["top"] : ["top", "bottom"]} style={styles.safe} testID={testID}>
      <ScreenGlow />
      <View style={styles.header}>
        <BackTitle title={title} />
      </View>
      {loading ? (
        <PageLoader label="Завантажуємо…" />
      ) : (
        <>
          <KeyboardAwareScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            bottomOffset={spacing.x3 + keyboardGap}
          >
            <View style={styles.card}>
              {children}
              <ContactError message={error} />
            </View>
          </KeyboardAwareScrollView>
          {footer ? (
            // Над клавіатурою safe area знизу не потрібна: зсуваємо низ на неї назад.
            <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>{footer}</KeyboardStickyView>
          ) : null}
        </>
      )}
    </SafeAreaView>
  );
}

type FieldsProps = {
  name: string;
  email: string;
  onName: (value: string) => void;
  onEmail: (value: string) => void;
  busy: boolean;
  testIDPrefix: string;
};

export function ContactFields({ name, email, onName, onEmail, busy, testIDPrefix }: FieldsProps) {
  return (
    <>
      <TextInput
        label="Ім'я"
        size="l"
        placeholder="Анна"
        value={name}
        onChangeText={onName}
        maxLength={LIMITS.name}
        editable={!busy}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        returnKeyType="next"
        testID={`${testIDPrefix}-name`}
      />
      <TextInput
        label="Email"
        size="l"
        placeholder="anna@example.com"
        value={email}
        onChangeText={onEmail}
        maxLength={LIMITS.email}
        editable={!busy}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        testID={`${testIDPrefix}-email`}
      />
    </>
  );
}

type RatingProps = {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled: boolean;
};

export function RatingPicker({ value, onChange, disabled }: RatingProps) {
  return (
    <Field label="Оцінка продукту (1–10)">
      <View style={styles.rating} accessibilityRole="radiogroup" accessibilityLabel="Оцінка продукту">
        {RATINGS.map((item) => {
          const active = value === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, disabled }}
              accessibilityLabel={`Оцінка ${item}`}
              disabled={disabled}
              testID={`feedback-rating-${item}`}
              onPress={() => {
                haptics.selection();
                onChange(toggleRating(value, item));
              }}
              style={({ pressed }) => [
                styles.ratingItem,
                active && styles.ratingActive,
                pressed && !active && styles.ratingPressed,
                disabled && styles.ratingDisabled,
              ]}
            >
              <Text variant="bodyStrong" color={cabinet.text}>
                {String(item)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Field>
  );
}

function ContactError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text
      variant="body"
      color={cabinet.supportError}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID="contact-error"
    >
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: cabinet.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg, // + 8 шапки = margin-top 20 картки
    paddingBottom: spacing.x3,
  },
  card: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.sm,
    backgroundColor: cabinet.surface,
    gap: spacing.lg,
  },
  rating: {
    flexDirection: "row",
    gap: RATING_GAP,
  },
  ratingItem: {
    flex: 1,
    height: RATING_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: cabinet.line,
    borderRadius: radii.pill,
    backgroundColor: cabinet.surface,
  },
  ratingActive: {
    borderColor: cabinet.black,
    backgroundColor: brand.lime,
  },
  ratingPressed: {
    borderColor: cabinet.text,
  },
  ratingDisabled: {
    opacity: 0.55,
  },
});
