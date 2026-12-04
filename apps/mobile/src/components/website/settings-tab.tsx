// Крок «Налаштування» — website-editor-settings-tab.tsx. Замість копіювання — «Поділитися».
import { router } from "expo-router";
import { Linking, Share, StyleSheet, View } from "react-native";

import { DOMAIN_SUFFIX, slugDraft } from "@/components/website/editor";
import { brand, cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Textarea } from "@/ui/textarea";
import { Pressable } from "@/ui/pressable";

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
  return (
    <View style={styles.root}>
      <Text variant="heading">Внесіть налаштування</Text>
      <Text color={cabinet.textSubtle}>Обери домен та внеси фінальні деталі</Text>
      <TextInput
        size="m"
        label="Адреса твого веб-сайту"
        value={props.slug}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        hint={`${props.slug || "your-wedding"}${DOMAIN_SUFFIX}`}
        testID="website-slug"
        onChangeText={(value) => props.onSlugChange(slugDraft(value))}
      />
      <Textarea
        label="Опис вебсайту"
        value={props.shareDescription}
        placeholder="Запрошуємо на наше весілля 25.07.27"
        hint="Цей опис буде видно, коли ви будете надсилати лінк на ваш сайт"
        testID="website-description"
        onChangeText={props.onDescriptionChange}
      />
      {props.published ? (
        <View style={styles.published}>
          <Button tone="ink" size="m" fullWidth onPress={() => void Linking.openURL(props.publicUrl)}>
            {"Перейти на сайт"}
          </Button>
          <Button tone="ghost" size="m" fullWidth onPress={() => void Share.share({ message: props.publicUrl })}>
            Поділитися
          </Button>
          <Button tone="ghost" size="m" fullWidth onPress={props.onEditSite}>
            {"Редагувати сайт"}
          </Button>
          <Pressable
            accessibilityRole="button"
            disabled={props.busy}
            testID="website-settings-unpublish"
            style={styles.link}
            onPress={props.onUnpublish}
          >
            <Text variant="buttonS" color={brand.blaze} style={styles.underline}>
              {props.busy ? "Скасовуємо…" : "Скасувати публікацію"}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.link} onPress={() => router.dismissTo("/")}>
            <Text variant="linkS" color={cabinet.textMuted} style={styles.underline}>
              Повернутись до вкладки Огляд
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  published: { gap: spacing.lg },
  link: { alignSelf: "center", paddingVertical: spacing.lg },
  underline: { textDecorationLine: "underline" },
});
