// Крок «Налаштування» — website-editor-settings-tab.tsx на вузькому екрані («Опублікувати» — у нижній панелі).
// Замість копіювання адреси й лінка — «Поділитися».
import { router } from "expo-router";
import { Linking, Share, StyleSheet, View } from "react-native";

import { DOMAIN_SUFFIX, slugFromAddress } from "@/components/website/editor";
import { ShareNodesIcon } from "@/icons/inspiration-icons";
import {
  ExternalLinkIcon,
  LinkIcon,
  PencilLineIcon,
} from "@/icons/website-icons";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Pressable } from "@/ui/pressable";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Textarea } from "@/ui/textarea";

type Props = {
  slug: string;
  publicUrl: string;
  shareDescription: string;
  published: boolean;
  busy: boolean;
  onSlugChange: (slug: string) => void;
  onDescriptionChange: (value: string) => void;
  onUnpublish: () => void;
  onEditSite: () => void;
};

export function SettingsTab(props: Props) {
  const share = () => void Share.share({ message: props.publicUrl });

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <Text variant="editorTitle" accessibilityRole="header">
          Внесіть налаштування
        </Text>
        <Text color={cabinet.textSubtle}>
          Обери домен та внеси фінальні деталі
        </Text>
      </View>
      {/* Сіра заливка полів зливається з сірою робочою зоною — кладемо їх на білу картку. */}
      <View style={styles.card}>
        <TextInput
          size="m"
          label="Адреса твого веб-сайту"
          value={props.slug ? `${props.slug}${DOMAIN_SUFFIX}` : ""}
          placeholder={`your-wedding${DOMAIN_SUFFIX}`}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          keyboardType="url"
          testID="website-slug"
          onChangeText={(value) => props.onSlugChange(slugFromAddress(value))}
          endAdornment={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Поділитися адресою"
              hitSlop={spacing.md}
              style={styles.adornment}
              onPress={share}
            >
              <ShareNodesIcon size={16} color={cabinet.editorMuted} />
            </Pressable>
          }
        />
        <Textarea
          label="Опис вебсайту"
          value={props.shareDescription}
          placeholder="Запрошуємо на наше весілля 25.07.27"
          hint="Цей опис буде видно, коли ви будете надсилати лінк на ваш сайт"
          testID="website-description"
          onChangeText={props.onDescriptionChange}
        />
      </View>
      {props.published ? (
        <>
          <View style={styles.live}>
            <View style={styles.liveHead}>
              <Text variant="editorLiveTitle">Опубліковано</Text>
              <View style={styles.badge}>
                <Text variant="bellBadge" color={cabinet.surface}>
                  LIVE
                </Text>
              </View>
            </View>
            <Text variant="bodyMedium">Ваш сайт уже в мережі</Text>
            <View style={styles.divider} />
            <View style={styles.liveActions}>
              <Button
                tone="black"
                size="s"
                fullWidth
                icon={<ExternalLinkIcon color={cabinet.surface} />}
                onPress={() => void Linking.openURL(props.publicUrl)}
              >
                {/* нерозривні пробіли: Button на Android губить останнє слово («Відкриті питання», 2.13) */}
                {"Перейти на сайт"}
              </Button>
              {/* .we-settings__btn--outline: біла кнопка на лаймовій картці */}
              <View style={styles.outline}>
                <Button
                  tone="ghost"
                  size="s"
                  fullWidth
                  icon={<LinkIcon />}
                  testID="website-settings-share"
                  onPress={share}
                >
                  Поділитися
                </Button>
              </View>
            </View>
          </View>
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              hitSlop={spacing.md}
              style={styles.link}
              onPress={props.onEditSite}
            >
              <PencilLineIcon />
              <Text variant="buttonS">Редагувати сайт</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={props.busy}
              hitSlop={spacing.md}
              testID="website-settings-unpublish"
              onPress={props.onUnpublish}
            >
              <Text color={cabinet.editorMuted} style={styles.underline}>
                {props.busy ? "Скасовуємо…" : "Скасувати публікацію"}
              </Text>
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            testID="website-settings-back"
            style={styles.back}
            onPress={() => router.back()}
          >
            <Text variant="bodyMedium" color={cabinet.surface}>
              Повернутись до вкладки Огляд
            </Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.xl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: cabinet.surface,
  },
  root: { gap: spacing.x3 },
  head: { gap: spacing.xs },
  adornment: { padding: spacing.sm, borderRadius: radii.sm },
  live: {
    gap: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: brand.lime,
  },
  liveHead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.lg,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxs,
    borderRadius: radii.pill,
    backgroundColor: brand.ink,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: cabinet.editorLiveDivider,
  },
  liveActions: { gap: spacing.md },
  outline: { borderRadius: radii.pill, backgroundColor: cabinet.surface },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing.xxl,
    rowGap: spacing.xl,
  },
  link: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  underline: { textDecorationLine: "underline" },
  back: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.x4,
    backgroundColor: cabinet.editorBack,
  },
});
