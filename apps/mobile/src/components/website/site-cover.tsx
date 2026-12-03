// Живе превʼю сайту: веб-сторінка /w/preview малює шаблон із даних апки, тож видно й чернетку.
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { siteUrl } from "@/lib/site-url";
import type { WebsiteContent } from "@/lib/website-api";
import { cabinet, radii } from "@/theme";

const COVER_RATIO = 361 / 333; // .ws-summary__cover на мобілці

type Props = {
  templateId: string;
  content: WebsiteContent;
  weddingDate: string | null;
};

export function SiteCover({ templateId, content, weddingDate }: Props) {
  const ref = useRef<WebView<object>>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const data = JSON.stringify({ templateId, content, weddingDate });
    ref.current?.injectJavaScript(`window.fataPreview && window.fataPreview(${data}); true;`);
  }, [ready, templateId, content, weddingDate]);

  return (
    <View
      style={styles.cover}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID="website-cover"
    >
      <WebView<object>
        ref={ref}
        source={{ uri: siteUrl("/w/preview?cover=1") }}
        onMessage={() => setReady(true)}
        scrollEnabled={false}
        style={styles.web}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    aspectRatio: COVER_RATIO,
    borderRadius: radii.lg,
    overflow: "hidden",
    backgroundColor: cabinet.photoBackground,
  },
  web: {
    backgroundColor: "transparent",
  },
});
