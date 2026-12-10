// Шапка, кроки й нижня панель редактора на мобілці (.we-header, .we-nav, .we-footer ≤960px).
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EDITOR_TABS, type EditorTab } from "@/components/website/editor";
import { BrandLogo } from "@/icons/brand-logo";
import { BackIcon } from "@/icons/cabinet-icons";
import { haptics } from "@/lib/haptics";
import { cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Stepper } from "@/ui/stepper";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HEADER_HEIGHT = 56;
const BACK_SIZE = 32;

export function EditorHeader({ error }: { error: boolean }) {
  return (
    <View>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Назад"
          testID="header-back"
          hitSlop={spacing.lg}
          style={styles.back}
          onPress={() => router.back()}
        >
          <BackIcon size={16} />
        </Pressable>
        <BrandLogo width={115} height={24} />
      </View>
      {/* У вебі автозбереження на мобілці приховане; помилку все ж показуємо */}
      {error ? (
        <Text variant="caption" color={cabinet.error} style={styles.error} testID="website-autosave">
          Помилка збереження
        </Text>
      ) : null}
    </View>
  );
}

const EDITOR_STEPS = EDITOR_TABS.map((item) => ({ id: item.id, label: item.label, testID: `website-tab-${item.id}` }));

export function EditorSteps({ active, onChange }: { active: EditorTab; onChange: (tab: EditorTab) => void }) {
  return (
    <View style={styles.steps}>
      <Stepper
        steps={EDITOR_STEPS}
        active={active}
        accessibilityLabel="Кроки конструктора сайту"
        onSelect={(id) => {
          const tab = EDITOR_TABS.find((item) => item.id === id);
          if (!tab) return;
          haptics.selection();
          onChange(tab.id);
        }}
      />
    </View>
  );
}

type FooterProps = {
  publish: boolean;
  publishing: boolean;
  publishDisabled: boolean;
  last: boolean;
  onPreview: () => void;
  onBack: () => void;
  onNext: () => void;
  onPublish: () => void;
};

export function EditorFooter(props: FooterProps) {
  const insets = useSafeAreaInsets();
  // Як у нижнього меню: кнопки ближче до home indicator, без подвійного відступу.
  return (
    <View style={[styles.footer, { paddingBottom: Math.max(spacing.md, insets.bottom - spacing.md) }]}>
      <Pressable accessibilityRole="button" testID="website-preview" hitSlop={spacing.lg} onPress={props.onPreview}>
        <Text variant="buttonM">Перегляд сайту ›</Text>
      </Pressable>
      {props.publish ? (
        <Button
          tone="blaze"
          size="m"
          fullWidth
          disabled={props.publishDisabled}
          loading={props.publishing}
          loadingText="Публікуємо…"
          testID="website-editor-publish"
          onPress={props.onPublish}
        >
          Опублікувати
        </Button>
      ) : (
        <View style={styles.nav}>
          <View style={styles.flex}>
            <Button tone="ghost" size="m" fullWidth testID="website-back" onPress={props.onBack}>
              Назад
            </Button>
          </View>
          <View style={styles.flex}>
            <Button tone="dark" size="m" fullWidth testID="website-next" onPress={props.onNext}>
              {props.last ? "Готово" : "Далі"}
            </Button>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Figma mobile-editor-*: логотип одразу біля стрілки, gap 16.
  header: { height: HEADER_HEIGHT, flexDirection: "row", alignItems: "center", gap: spacing.xl, paddingHorizontal: spacing.xl },
  back: {
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
    backgroundColor: cabinet.background,
  },
  error: { textAlign: "center" },
  steps: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  footer: {
    alignItems: "center",
    gap: spacing.xl,
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: cabinet.lineNeutral,
  },
  nav: { flexDirection: "row", gap: spacing.lg, alignSelf: "stretch" },
  flex: { flex: 1 },
});
