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
import { EditorFooter, EditorHeader, EditorSteps } from "@/components/website/editor-chrome";
import { SettingsTab } from "@/components/website/settings-tab";
import { SitePreviewModal } from "@/components/website/site-preview-modal";
import { useWebsiteEditor } from "@/components/website/use-website-editor";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { siteUrl } from "@/lib/site-url";
import { cabinet, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { PageLoader } from "@/ui/page-loader";

export function WebsiteEditorScreen() {
  const editor = useWebsiteEditor();
  const [tab, setTab] = useState<EditorTab>("design");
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
    <SafeAreaView edges={["top"]} style={styles.safe} testID="screen-website-editor">
      <EditorHeader error={editor.autosave === "error"} onPreview={() => setPreview(true)} />
      <EditorSteps active={tab} onChange={setTab} />
      {/* key: кожен крок починається згори */}
      <KeyboardAwareScrollView
        key={tab}
        style={styles.work}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bottomOffset={spacing.x5}
      >
        {tab === "design" ? (
          <DesignTab
            templateId={editor.templateId}
            custom={Boolean(content.customDesign?.chosen)}
            requestedAt={content.customDesign?.requestedAt || null}
            slug={editor.slug}
            content={content}
            weddingDate={knownWeddingDate(site.wedding)}
            onSelect={(id) => {
              editor.changeTemplate(id);
              if (content.customDesign?.chosen) editor.changeCustomDesign({ chosen: false });
            }}
            onCustom={() => editor.changeCustomDesign({ chosen: true })}
            onRequested={() => editor.changeCustomDesign({ chosen: true, requestedAt: new Date().toISOString() })}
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
      <EditorFooter
        publish={publishStep}
        publishing={editor.busy}
        publishDisabled={editor.slug.trim().length < 2}
        last={index >= EDITOR_TABS.length - 1}
        onBack={() => step(-1)}
        onNext={() => step(1)}
        onPublish={() => void editor.setPublished(true)}
      />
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
  safe: { flex: 1, backgroundColor: cabinet.surface },
  header: { paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
  // Робоча зона сіра, як фон кабінету; шапка й низ білі.
  work: { backgroundColor: cabinet.background },
  content: { padding: spacing.xl },
});
