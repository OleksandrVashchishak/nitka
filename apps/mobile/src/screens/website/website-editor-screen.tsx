// Редактор сайту — крок 2.16b–d. Еталон: website-editor.tsx на вузькому екрані:
// три кроки, «Перегляд сайту», «Назад / Далі» або «Опублікувати», автозбереження.
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/cabinet/empty-state";
import { BackTitle } from "@/components/cabinet/page-header";
import { ContentTab } from "@/components/website/content-tab";
import { DesignTab } from "@/components/website/design-tab";
import { EDITOR_TABS, type EditorTab } from "@/components/website/editor";
import { SettingsTab } from "@/components/website/settings-tab";
import { SitePreviewModal } from "@/components/website/site-preview-modal";
import { useWebsiteEditor } from "@/components/website/use-website-editor";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { siteUrl } from "@/lib/site-url";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ChoiceChips } from "@/ui/choice-chips";
import { PageLoader } from "@/ui/page-loader";
import { Text } from "@/ui/text";

const AUTOSAVE_LABEL = { saved: "Авто-збереження", saving: "Зберігаємо…", error: "Помилка збереження" };

export function WebsiteEditorScreen() {
  const editor = useWebsiteEditor();
  const [tab, setTab] = useState<EditorTab>("design");
  const [custom, setCustom] = useState(false);
  const [preview, setPreview] = useState(false);
  const { site, content } = editor;

  if (editor.loading) return <PageLoader label="Відкриваємо редактор…" />;

  if (!site || !content) {
    return (
      <SafeAreaView edges={["top"]} style={styles.safe}>
        <View style={styles.header}>
          <BackTitle title="Редактор" />
        </View>
        <View style={styles.content}>
          <EmptyState
            title="Проблеми на сервері"
            description={editor.error ?? undefined}
            actions={
              <Button tone="ink" size="m" onPress={editor.retry}>
                Спробувати ще
              </Button>
            }
          />
        </View>
      </SafeAreaView>
    );
  }

  const index = EDITOR_TABS.findIndex((item) => item.id === tab);
  const publishStep = tab === "settings" && !site.published;

  function step(delta: number) {
    const next = EDITOR_TABS[index + delta];
    if (next) setTab(next.id);
    else router.back();
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safe} testID="screen-website-editor">
      <View style={styles.header}>
        <BackTitle
          title="Редактор"
          end={
            <Text
              variant="caption"
              color={editor.autosave === "error" ? cabinet.error : cabinet.textMuted}
              testID="website-autosave"
            >
              {AUTOSAVE_LABEL[editor.autosave]}
            </Text>
          }
        />
        <ChoiceChips<EditorTab> label="Крок редактора" testID="website-tabs" value={tab} options={EDITOR_TABS} onChange={setTab} />
      </View>
      {/* key: кожен крок починається згори */}
      <KeyboardAwareScrollView
        key={tab}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        {tab === "design" ? (
          <DesignTab
            templateId={editor.templateId}
            custom={custom}
            slug={editor.slug}
            onSelect={(id) => {
              setCustom(false);
              editor.changeTemplate(id);
            }}
            onCustom={() => setCustom(true)}
          />
        ) : null}
        {tab === "content" ? (
          <ContentTab content={content} names={editor.names} onChange={editor.changeContent} onNamesChange={editor.changeNames} />
        ) : null}
        {tab === "settings" ? (
          <SettingsTab
            slug={editor.slug}
            publicUrl={siteUrl(site.publicPath)}
            shareDescription={content.shareDescription}
            published={site.published}
            busy={editor.busy}
            onSlugChange={editor.changeSlug}
            onDescriptionChange={(shareDescription) => editor.changeContent({ ...content, shareDescription })}
            onUnpublish={() => void editor.setPublished(false)}
            onEditSite={() => setTab("content")}
          />
        ) : null}
      </KeyboardAwareScrollView>
      <View style={styles.footer}>
        <Button tone="ghost" size="s" fullWidth testID="website-preview" onPress={() => setPreview(true)}>
          Перегляд сайту
        </Button>
        {publishStep ? (
          <Button
            tone="ink"
            size="m"
            fullWidth
            disabled={editor.slug.trim().length < 2}
            loading={editor.busy}
            loadingText="Публікуємо…"
            testID="website-editor-publish"
            onPress={() => void editor.setPublished(true)}
          >
            Опублікувати
          </Button>
        ) : (
          <View style={styles.nav}>
            <View style={styles.flex}>
              <Button tone="ghost" size="m" fullWidth testID="website-back" onPress={() => step(-1)}>
                Назад
              </Button>
            </View>
            <View style={styles.flex}>
              <Button tone="ink" size="m" fullWidth testID="website-next" onPress={() => step(1)}>
                {index >= EDITOR_TABS.length - 1 ? "Готово" : "Далі"}
              </Button>
            </View>
          </View>
        )}
      </View>
      <SitePreviewModal
        open={preview}
        onClose={() => setPreview(false)}
        templateId={editor.templateId}
        content={content}
        weddingDate={knownWeddingDate(site.wedding)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cabinet.background },
  header: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.md },
  content: { padding: spacing.xl },
  footer: { gap: spacing.lg, padding: spacing.xl, borderTopWidth: 1, borderTopColor: cabinet.lineNeutral },
  nav: { flexDirection: "row", gap: spacing.lg },
  flex: { flex: 1 },
});
