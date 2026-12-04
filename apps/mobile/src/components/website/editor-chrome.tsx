// Шапка, кроки й нижня панель редактора на мобілці (.we-header, .we-nav, .we-footer ≤960px).
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";

import { EDITOR_TABS, type EditorTab } from "@/components/website/editor";
import { BrandLogo } from "@/icons/brand-logo";
import { BackIcon } from "@/icons/cabinet-icons";
import { haptics } from "@/lib/haptics";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { Text } from "@/ui/text";
import { Pressable } from "@/ui/pressable";

const HEADER_HEIGHT = 56;
const BACK_SIZE = 32;
const STEP_SIZE = 24;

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

export function EditorSteps({ active, onChange }: { active: EditorTab; onChange: (tab: EditorTab) => void }) {
  const activeIndex = EDITOR_TABS.findIndex((item) => item.id === active);
  return (
    <View style={styles.steps}>
      {EDITOR_TABS.map((item, index) => {
        const done = index < activeIndex;
        const current = index === activeIndex;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: current }}
            testID={`website-tab-${item.id}`}
            hitSlop={spacing.lg}
            style={styles.step}
            onPress={() => {
              haptics.selection();
              onChange(item.id);
            }}
          >
            <View style={[styles.num, current && styles.numActive, done && styles.numDone]}>
              <Text variant="step" color={done ? cabinet.surface : current ? brand.wine : cabinet.stepInactive}>
                {done ? "✓" : String(index + 1)}
              </Text>
            </View>
            <Text variant="step" color={done || current ? cabinet.textStrong : cabinet.stepInactive}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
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
  return (
    <View style={styles.footer}>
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
  header: { height: HEADER_HEIGHT, alignItems: "center", justifyContent: "center" },
  back: {
    position: "absolute",
    left: spacing.xl,
    width: BACK_SIZE,
    height: BACK_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.lg,
    backgroundColor: cabinet.background,
  },
  error: { textAlign: "center" },
  steps: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  step: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  num: {
    width: STEP_SIZE,
    height: STEP_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: STEP_SIZE / 2,
    borderWidth: 1,
    borderColor: cabinet.stepInactive,
  },
  numActive: { borderColor: brand.wine },
  numDone: { borderColor: brand.wine, backgroundColor: brand.wine },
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
