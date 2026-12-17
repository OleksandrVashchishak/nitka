// Крок «Дизайн» (як вибір дизайну іменних карток): велике прев'ю обраної теми, під ним сітка
// 2×2 з чотирьох тем і окрема картка «Хочете унікальний дизайн?» — заявка на власний дизайн.
// Мініатюра теми — початок справжнього сайту в цій темі з даними пари, а не фото з лендингу.
import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { CUSTOM_DESIGN, DESIGNS } from "@/components/website/editor";
import { SiteWeb } from "@/components/website/site-web";
import { formatEditDate } from "@/components/website/website";
import {
  ChatIcon,
  HeartIcon,
  SparkleIcon,
  SparklesIcon,
} from "@/icons/website-icons";
import { CheckIcon, ChevronDownIcon } from "@/icons/list-icons";
import { useAuthStore } from "@/lib/auth-store";
import { submitContactMessage } from "@/lib/contact-api";
import { haptics } from "@/lib/haptics";
import { isCompleteUaPhone } from "@/lib/phone-mask";
import type { WebsiteContent } from "@/lib/website-api";
import { toast } from "@/lib/toast";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PhoneInput } from "@/ui/phone-input";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Pressable } from "@/ui/pressable";

const SITE_BASE_WIDTH = 361; // ширина, у якій малюємо мініатюру сайту перед зменшенням
const SITE_THUMB_RATIO = 361 / 333; // як обкладинка на дашборді сайту
const TILE_PAD = 6;
const TILE_RADIUS = 10;
const ACTIVE_BORDER = 2;
const CHECK = 18;
const CUSTOM_THUMB = 56;
const customPhoto = require("../../../assets/images/custom-design.jpg");
const COLLAGE = [
  {
    source: require("../../../assets/images/custom-design-thumb-1.jpg"),
    left: 12.6,
    top: 5.6,
    rotate: "-10deg",
  },
  {
    source: require("../../../assets/images/custom-design-thumb-2.jpg"),
    left: 106.5,
    top: 15.6,
    rotate: "10deg",
  },
  {
    source: require("../../../assets/images/custom-design-thumb-3.jpg"),
    left: 59.2,
    top: 0,
    rotate: "0deg",
  },
] as const;
const BENEFITS = [
  { text: "Дизайн з нуля, без шаблонів", Icon: SparklesIcon },
  { text: "Про вашу історію та стиль", Icon: HeartIcon },
  { text: "Особистий дизайнер на зв’язку", Icon: ChatIcon },
] as const;

type Props = {
  templateId: string;
  custom: boolean;
  slug: string;
  content: WebsiteContent;
  weddingDate: string | null;
  onSelect: (templateId: string) => void;
  onCustom: () => void;
  /** Коли заявку на кастомний дизайн уже надсилали (ISO), щоб не просити вдруге. */
  requestedAt: string | null;
  onRequested: () => void;
};

export function DesignTab({
  templateId,
  custom,
  slug,
  content,
  weddingDate,
  onSelect,
  onCustom,
  requestedAt,
  onRequested,
}: Props) {
  const selected = DESIGNS.find((d) => d.id === templateId) ?? DESIGNS[0];
  return (
    <View style={styles.root}>
      <Text variant="editorTitle">Оберіть дизайн</Text>
      <Text color={cabinet.textSubtle}>
        Оберіть вигляд для вашого весільного сайту. Зміни можна робити в
        будь-який момент.
      </Text>

      {/* Велике прев'ю обраного — як в іменних картках: дивимось тут, обираємо в сітці нижче. */}
      <View style={styles.previewCard}>
        {custom ? (
          <Image source={customPhoto} style={styles.preview} contentFit="cover" contentPosition="top" accessible={false} />
        ) : (
          <View
            style={styles.preview}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="website-design-preview"
          >
            <SiteWeb templateId={selected.id} content={content} weddingDate={weddingDate} cover />
          </View>
        )}
        <View style={styles.previewText}>
          <Text variant="subheading">{custom ? CUSTOM_DESIGN.name : selected.name}</Text>
          <Text variant="caption" color={cabinet.textSubtle}>
            {custom ? CUSTOM_DESIGN.description : selected.description}
          </Text>
        </View>
      </View>

      <View style={styles.grid}>
        {DESIGNS.map((option) => {
          const active = !custom && option.id === templateId;
          return (
            <Pressable
              feedback="scale"
              key={option.id}
              accessibilityRole="button"
              accessibilityLabel={option.name}
              accessibilityState={{ selected: active }}
              testID={`website-design-${option.id}`}
              style={[styles.tile, active && styles.tileActive]}
              onPress={() => {
                if (!active) haptics.selection();
                onSelect(option.id);
              }}
            >
              <ScaledSite templateId={option.id} content={content} weddingDate={weddingDate} />
              <Text variant="caption" numberOfLines={1} style={styles.tileName}>
                {option.name}
              </Text>
              {active ? (
                <View style={styles.check} pointerEvents="none">
                  <CheckIcon size={12} color={cabinet.surface} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {/* Кастомний дизайн — не тема, а замовлення: окрема картка, що відкриває заявку. */}
      <Pressable
        feedback="scale"
        accessibilityRole="button"
        accessibilityState={{ selected: custom }}
        testID={`website-design-${CUSTOM_DESIGN.id}`}
        style={[styles.customCard, custom && styles.tileActive]}
        onPress={() => {
          haptics.selection();
          onCustom();
        }}
      >
        <Image source={customPhoto} style={styles.customThumbSmall} contentFit="cover" accessible={false} />
        <View style={styles.flex}>
          <Text variant="bodyMedium">Хочете унікальний дизайн?</Text>
          <Text variant="caption" color={cabinet.textSubtle}>
            Замовте оригінальний дизайн сайту саме для вас
          </Text>
        </View>
        <View style={styles.chevronRight}>
          <ChevronDownIcon size={14} color={cabinet.textSubtle} />
        </View>
      </Pressable>

      {custom ? (
        <CustomDesignForm
          slug={slug}
          requestedAt={requestedAt}
          onRequested={onRequested}
        />
      ) : null}
    </View>
  );
}

/**
 * Мініатюра сайту в плитці: WebView малює сайт у звичній ширині прев'ю й зменшується
 * масштабом — інакше у вузькій плитці сайт перебудувався б у стиснуту верстку.
 */
function ScaledSite(props: { templateId: string; content: WebsiteContent; weddingDate: string | null }) {
  const [width, setWidth] = useState(0);
  const scale = width / SITE_BASE_WIDTH;
  return (
    <View
      style={styles.tileThumb}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width > 0 ? (
        <View style={[styles.scaled, { transform: [{ scale }] }]}>
          <SiteWeb {...props} cover />
        </View>
      ) : null}
    </View>
  );
}

type FormProps = {
  slug: string;
  requestedAt: string | null;
  onRequested: () => void;
};

function CustomDesignForm({ slug, requestedAt, onRequested }: FormProps) {
  const user = useAuthStore((state) => state.user);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [again, setAgain] = useState(false);
  const sent = Boolean(requestedAt) && !again;
  const canSubmit = name.trim().length > 0 && isCompleteUaPhone(phone);

  async function submit() {
    if (!canSubmit || sending || !user) return;
    setSending(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: user.email,
        message: [
          "Заявка на індивідуальний дизайн сайту.",
          `Телефон: ${phone}`,
          slug ? `Сайт: ${slug}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      });
      haptics.success();
      onRequested();
      toast.success("Заявку надіслано — передзвонимо");
      setPhone("");
      setAgain(false);
    } catch (err) {
      haptics.error();
      toast.error(
        "Не вдалось надіслати заявку",
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <View style={styles.form}>
        <View style={styles.hero}>
          <View style={styles.collage} accessible={false}>
            {COLLAGE.map((thumb, index) => (
              <Image
                key={index}
                source={thumb.source}
                style={[
                  styles.collageThumb,
                  {
                    left: thumb.left,
                    top: thumb.top,
                    transform: [{ rotate: thumb.rotate }],
                  },
                ]}
                contentFit="cover"
              />
            ))}
            <View style={styles.sparkle}>
              <SparkleIcon />
            </View>
          </View>
          <View style={styles.eyebrow}>
            <Text variant="notifGroup" color={brand.blaze}>
              ІНДИВІДУАЛЬНИЙ ДИЗАЙН
            </Text>
          </View>
          <Text variant="heading">
            Хочете щось дуже оригінальне, стильне й особливе — саме про вас?
          </Text>
          <Text variant="bodyRelaxed" color={cabinet.textSubtle}>
            Ми створимо для вас ваше запрошення. Наш дизайнер розробить сайт з
            нуля: під вашу історію кохання, стиль весілля та улюблені кольори.
            Жодних шаблонів — тільки ви двоє.
          </Text>
        </View>
        <View style={styles.benefits}>
          {BENEFITS.map(({ text, Icon }) => (
            <View key={text} style={styles.benefit}>
              <Icon />
              <Text variant="bodyMedium" style={styles.flex}>
                {text}
              </Text>
            </View>
          ))}
        </View>
        <View style={styles.divider} />
        {sent && requestedAt ? (
          <View style={styles.orderHead} testID="website-custom-sent">
            <Text variant="notifEmptyTitle">{`Заявку надіслано ${formatEditDate(requestedAt)}`}</Text>
            <Text variant="notifText" color={cabinet.textSubtle}>
              Ми передзвонимо, щоб обговорити ваші ідеї та деталі.
            </Text>
          </View>
        ) : (
          <View style={styles.order}>
            <View style={styles.orderHead}>
              <Text variant="notifEmptyTitle">
                Залиште заявку — ми вам передзвонимо
              </Text>
              <Text variant="notifText" color={cabinet.textSubtle}>
                Обговоримо ваші ідеї та деталі. Це ні до чого вас не зобов’язує.
              </Text>
            </View>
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
            <PhoneInput
              label="Номер телефону*"
              size="m"
              value={phone}
              testID="website-custom-phone"
              onChange={setPhone}
            />
          </View>
        )}
      </View>
      {sent ? (
        <Button
          tone="ghost"
          size="m"
          fullWidth
          testID="website-custom-again"
          onPress={() => setAgain(true)}
        >
          Надіслати ще одну заявку
        </Button>
      ) : (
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
      )}
    </>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  previewCard: {
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
  },
  preview: {
    aspectRatio: SITE_THUMB_RATIO,
    borderRadius: radii.lg / 2,
    overflow: "hidden",
    backgroundColor: cabinet.photoBackground,
  },
  previewText: { gap: spacing.xs, paddingTop: spacing.lg, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.md,
  },
  tile: {
    width: "48.5%",
    padding: TILE_PAD,
    borderRadius: TILE_RADIUS,
    borderWidth: 1,
    borderColor: cabinet.divider,
    backgroundColor: cabinet.surface,
  },
  // Рамка товща на 1px — відступ менший на 1px, щоб плитка не стрибала.
  tileActive: {
    padding: TILE_PAD - 1,
    borderWidth: ACTIVE_BORDER,
    borderColor: brand.ink,
  },
  tileThumb: {
    aspectRatio: SITE_THUMB_RATIO,
    borderRadius: TILE_RADIUS - 4,
    overflow: "hidden",
    backgroundColor: cabinet.photoBackground,
  },
  scaled: {
    width: SITE_BASE_WIDTH,
    aspectRatio: SITE_THUMB_RATIO,
    transformOrigin: "top left",
  },
  tileName: { marginTop: spacing.sm, marginBottom: spacing.xs, textAlign: "center" },
  check: {
    position: "absolute",
    top: -CHECK / 3,
    right: -CHECK / 3,
    width: CHECK,
    height: CHECK,
    borderRadius: CHECK / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: brand.ink,
  },
  customCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    padding: TILE_PAD + spacing.sm,
    borderRadius: TILE_RADIUS,
    borderWidth: 1,
    borderColor: cabinet.divider,
    backgroundColor: cabinet.surface,
  },
  chevronRight: { transform: [{ rotate: "-90deg" }] },
  customThumbSmall: { width: CUSTOM_THUMB, height: CUSTOM_THUMB, borderRadius: TILE_RADIUS - 2 },
  // Заявка — Figma mobile-editor-design-custom-order («Custom Design Order»).
  form: {
    gap: spacing.xxl,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.x3,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: cabinet.lineNeutral,
    backgroundColor: cabinet.surface,
    boxShadow: cabinet.customDesignShadow,
  },
  hero: { gap: spacing.lg },
  collage: { width: 176, height: 89.6 },
  collageThumb: {
    position: "absolute",
    width: 57.6,
    height: 76.8,
    borderRadius: 6.4,
    borderWidth: 2.4,
    borderColor: cabinet.surface,
    boxShadow: cabinet.collageShadow,
  },
  sparkle: { position: "absolute", left: 158.4, top: -3.2 },
  eyebrow: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.ml,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: cabinet.customDesignEyebrow,
  },
  benefits: { gap: spacing.md },
  benefit: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.lx,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cabinet.lineNeutral,
    backgroundColor: cabinet.customDesignTile,
  },
  flex: { flex: 1 },
  divider: { height: 1, backgroundColor: cabinet.lineNeutral },
  order: { gap: spacing.xl },
  orderHead: { gap: spacing.xs },
});
