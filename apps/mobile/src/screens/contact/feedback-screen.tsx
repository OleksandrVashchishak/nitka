// «Відгуки і пропозиції» — крок 2.9. Еталон: feedback-page.tsx на мобілці (≤767px):
// ім'я, email, оцінка 1–10 (повторний тап знімає), чотири запитання, закріплений низ
// «Скасувати» / «Надіслати». Порожню форму не шлемо: «Поставте оцінку або напишіть відгук».
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  EMPTY_ANSWERS,
  FEEDBACK_EMPTY_ERROR,
  LIMITS,
  QUESTIONS,
  feedbackMessage,
} from "@/components/contact/contact-form";
import { ContactFields, ContactShell, RatingPicker } from "@/components/contact/contact-ui";
import { useContactForm } from "@/components/contact/use-contact-form";
import { toast } from "@/lib/toast";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Textarea } from "@/ui/textarea";

/** .cabinet-feedback-text: min-height 60, але `rows={3}` вебу дає вищу: 3 × 20 + відступи 28 + рамка 2 */
const ANSWER_MIN_HEIGHT = 90;
/** Висота `Button` size l */
const BUTTON_HEIGHT = 56;
/** .cabinet-feedback-page__mobile-bar: відступ + кнопка + відступ */
const BAR_HEIGHT = spacing.xl * 2 + BUTTON_HEIGHT;

export function FeedbackScreen() {
  const form = useContactForm();
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState<number | null>(null);
  const [answers, setAnswers] = useState(EMPTY_ANSWERS);

  async function onSubmit() {
    if (form.busy) return;
    const message = feedbackMessage(rating, answers);
    if (!message) {
      form.fail(FEEDBACK_EMPTY_ERROR);
      return;
    }
    if (await form.send(message)) {
      setRating(null);
      setAnswers(EMPTY_ANSWERS);
      toast.success("Дякуємо за відгук", "Він допоможе нам стати кращими");
    }
  }

  const footer = (
    <View style={[styles.bar, { paddingBottom: spacing.xl + insets.bottom }]}>
      <View style={styles.barItem}>
        <Button tone="ghost" size="l" fullWidth disabled={form.busy} testID="feedback-cancel" onPress={() => router.back()}>
          Скасувати
        </Button>
      </View>
      <View style={styles.barItem}>
        <Button
          tone="ink"
          size="l"
          fullWidth
          loading={form.busy}
          loadingText="Надсилаємо…"
          testID="feedback-submit"
          onPress={() => void onSubmit()}
        >
          Надіслати
        </Button>
      </View>
    </View>
  );

  return (
    <ContactShell title="Відгуки і пропозиції" testID="screen-feedback" loading={form.loading} error={form.error} footer={footer} keyboardGap={BAR_HEIGHT}>
      <ContactFields
        name={form.name}
        email={form.email}
        onName={form.setName}
        onEmail={form.setEmail}
        busy={form.busy}
        testIDPrefix="feedback"
      />
      <RatingPicker value={rating} onChange={setRating} disabled={form.busy} />
      {QUESTIONS.map((q) => (
        <Textarea
          key={q.key}
          label={q.label}
          placeholder={q.placeholder}
          value={answers[q.key]}
          onChangeText={(value) => setAnswers((prev) => ({ ...prev, [q.key]: value }))}
          maxLength={LIMITS.answer}
          minHeight={ANSWER_MIN_HEIGHT}
          editable={!form.busy}
          testID={`feedback-${q.key}`}
        />
      ))}
    </ContactShell>
  );
}

const styles = StyleSheet.create({
  // .cabinet-feedback-page__mobile-bar
  bar: {
    flexDirection: "row",
    gap: spacing.xl,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.x3,
    backgroundColor: cabinet.surface,
  },
  barItem: {
    flex: 1,
  },
});
