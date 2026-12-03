// Крок «Дизайн»: чотири теми й заявка на власний дизайн (website-editor-design-tab / -custom-design).
import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CUSTOM_DESIGN, DESIGNS } from "@/components/website/editor";
import { useAuthStore } from "@/lib/auth-store";
import { submitContactMessage } from "@/lib/contact-api";
import { haptics } from "@/lib/haptics";
import { isCompleteUaPhone } from "@/lib/phone-mask";
import { siteUrl } from "@/lib/site-url";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PhoneInput } from "@/ui/phone-input";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";

const THUMB_RATIO = 361 / 177;
const FEATURES = ["Дизайн з нуля, без шаблонів", "Про вашу історію та стиль", "Особистий дизайнер на зв’язку"];

type Props = {
  templateId: string;
  custom: boolean;
  slug: string;
  onSelect: (templateId: string) => void;
  onCustom: () => void;
};

export function DesignTab({ templateId, custom, slug, onSelect, onCustom }: Props) {
  return (
    <View style={styles.root}>
      <Text variant="heading">Оберіть дизайн</Text>
      <Text color={cabinet.textSubtle}>
        Оберіть вигляд для вашого весільного сайту. Зміни можна робити в будь-який момент.
      </Text>
      {[...DESIGNS, CUSTOM_DESIGN].map((option) => {
        const isCustom = option.id === CUSTOM_DESIGN.id;
        const active = isCustom ? custom : !custom && option.id === templateId;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            testID={`website-design-${option.id}`}
            style={[styles.card, active && styles.active]}
            onPress={() => {
              haptics.selection();
              if (isCustom) onCustom();
              else onSelect(option.id);
            }}
          >
            <Image source={siteUrl(option.thumb)} style={styles.thumb} contentFit="cover" accessible={false} />
            <View style={styles.cardText}>
              <Text variant="subheading">{option.name}</Text>
              <Text variant="caption" color={cabinet.textSubtle}>
                {option.description}
              </Text>
            </View>
          </Pressable>
        );
      })}
      {custom ? <CustomDesignForm slug={slug} /> : null}
    </View>
  );
}

function CustomDesignForm({ slug }: { slug: string }) {
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const canSubmit = name.trim().length > 0 && isCompleteUaPhone(phone);

  async function submit() {
    if (!canSubmit || sending || !user) return;
    setSending(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: user.email,
        message: ["Заявка на індивідуальний дизайн сайту.", `Телефон: ${phone}`, slug ? `Сайт: ${slug}` : ""]
          .filter(Boolean)
          .join("\n"),
      });
      haptics.success();
      toast.success("Заявку надіслано", "Ми передзвонимо найближчим часом");
      setPhone("");
    } catch (err) {
      haptics.error();
      toast.error("Не вдалось надіслати заявку", err instanceof Error ? err.message : undefined);
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.form}>
      <Text variant="subheading">Хочете щось дуже оригінальне, стильне й особливе — саме про вас?</Text>
      <Text>
        Ми створимо для вас ваше запрошення. Наш дизайнер розробить сайт з нуля: під вашу історію кохання, стиль весілля
        та улюблені кольори. Жодних шаблонів — тільки ви двоє.
      </Text>
      {FEATURES.map((feature) => (
        <Text key={feature} variant="bodyStrong">{`• ${feature}`}</Text>
      ))}
      <Text variant="subheading">Залиште заявку — ми вам передзвонимо</Text>
      <Text color={cabinet.textSubtle}>Обговоримо ваші ідеї та деталі. Це ні до чого вас не зобов’язує.</Text>
      <TextInput
        label="Ім’я*"
        size="m"
        value={name}
        placeholder="Як до вас звертатися"
        autoComplete="name"
        maxLength={120}
        testID="website-custom-name"
        onChangeText={setName}
      />
      <PhoneInput label="Номер телефону*" size="m" value={phone} testID="website-custom-phone" onChange={setPhone} />
      <Button
        tone="accent"
        size="m"
        fullWidth
        disabled={!canSubmit}
        loading={sending}
        loadingText="Надсилаємо…"
        testID="website-custom-send"
        onPress={() => void submit()}
      >
        Замовити дзвінок
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  card: { borderRadius: radii.lg, borderWidth: 2, borderColor: "transparent", backgroundColor: cabinet.surface, overflow: "hidden" },
  active: { borderColor: brand.ink },
  thumb: { aspectRatio: THUMB_RATIO, backgroundColor: cabinet.photoBackground },
  cardText: { gap: spacing.xs, padding: spacing.xl },
  form: { gap: spacing.lg, padding: spacing.xl, borderRadius: radii.lg, backgroundColor: cabinet.surface },
});
