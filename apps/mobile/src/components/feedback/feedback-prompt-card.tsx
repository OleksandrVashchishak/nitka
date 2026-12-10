// Салатова картка під привітанням на Огляді (лише до весілля — після є своя кнопка відгуку):
// «Як вам fata.studio?» з оцінкою 1–10. Один дотик — оцінку
// надіслано; далі можна дописати, що покращити, або просто закрити. Лист іде туди ж,
// куди й повна форма «Відгуки та пропозиції». Коли показувати — use-feedback-prompt.ts.
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { contactDefaults, LIMITS, sendErrorText } from "@/components/contact/contact-form";
import { CloseIcon } from "@/icons/list-icons";
import { useAuthStore } from "@/lib/auth-store";
import { submitContactMessage } from "@/lib/contact-api";
import type { Wedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { Textarea } from "@/ui/textarea";

import { quickFeedbackMessage } from "@/lib/feedback-prompt";

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const RATING_HEIGHT = 36;
const COMMENT_MIN_HEIGHT = 80;
const CLOSE_HIT_SLOP = 12;

type Props = {
  wedding: Pick<Wedding, "partnerOneName">;
  onDismiss: () => void;
  onRated: () => void;
  onDone: () => void;
};

export function FeedbackPromptCard({ wedding, onDismiss, onRated, onDone }: Props) {
  const user = useAuthStore((s) => s.user);
  const [rating, setRating] = useState<number | null>(null);
  const [rated, setRated] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(message: string) {
    const { name, email } = contactDefaults(wedding, user);
    setBusy(true);
    try {
      await submitContactMessage({ name, email, message });
      haptics.success();
      return true;
    } catch (error) {
      haptics.error();
      toast.error(sendErrorText(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function rate(value: number) {
    if (busy) return;
    haptics.selection();
    setRating(value);
    if (await send(quickFeedbackMessage(value))) {
      setRated(true);
      onRated();
    } else {
      setRating(null);
    }
  }

  async function sendComment() {
    if (busy || rating === null || !comment.trim()) return;
    if (await send(quickFeedbackMessage(rating, comment))) {
      toast.success("Дякуємо за відгук");
      onDone();
    }
  }

  return (
    <View style={styles.card} testID="feedback-prompt">
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text variant="ctaTitle">{rated ? "Дякуємо! Що б ви покращили?" : "Як вам fata.studio?"}</Text>
          <Text variant="small" color={cabinet.textSubtle}>
            {rated ? "Необов'язково, але дуже допоможе" : "Оцініть від 1 до 10 — один дотик"}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rated ? "Закрити" : "Не зараз"}
          hitSlop={CLOSE_HIT_SLOP}
          disabled={busy}
          onPress={rated ? onDone : onDismiss}
          testID="feedback-prompt-close"
        >
          <CloseIcon size={16} color={cabinet.text} />
        </Pressable>
      </View>

      {rated ? (
        <>
          <Textarea
            placeholder="Що заважає або чого бракує"
            value={comment}
            onChangeText={setComment}
            maxLength={LIMITS.answer}
            minHeight={COMMENT_MIN_HEIGHT}
            editable={!busy}
            testID="feedback-prompt-comment"
          />
          <View style={styles.actions}>
            <Button
              tone="ink"
              size="s"
              loading={busy}
              disabled={!comment.trim()}
              testID="feedback-prompt-send"
              onPress={() => void sendComment()}
            >
              Надіслати
            </Button>
          </View>
        </>
      ) : (
        <View>
          <View style={styles.ratings} accessibilityRole="radiogroup" accessibilityLabel="Оцінка fata.studio">
            {RATINGS.map((value) => {
              const active = rating === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active, disabled: busy }}
                  accessibilityLabel={`Оцінка ${value}`}
                  disabled={busy}
                  onPress={() => void rate(value)}
                  style={({ pressed }) => [
                    styles.rating,
                    active && styles.ratingActive,
                    pressed && !active && styles.ratingPressed,
                  ]}
                  testID={`feedback-prompt-rating-${value}`}
                >
                  <Text variant="bodyStrong" color={active ? brand.lime : cabinet.text}>
                    {String(value)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.scale}>
            <Text variant="caption" color={cabinet.textSubtle}>
              Зовсім ні
            </Text>
            <Text variant="caption" color={cabinet.textSubtle}>
              Дуже подобається
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: brand.lime,
  },
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },
  headText: {
    flex: 1,
    gap: spacing.xs,
  },
  ratings: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  rating: {
    flex: 1,
    height: RATING_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    backgroundColor: cabinet.surface,
  },
  ratingActive: {
    backgroundColor: cabinet.text,
  },
  ratingPressed: {
    backgroundColor: cabinet.limePressed,
  },
  scale: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  actions: {
    alignItems: "flex-start",
  },
});
