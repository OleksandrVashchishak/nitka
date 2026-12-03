// Шаблон сайту в WebView: /w/preview малює дані, які передає апка (DECISIONS.md №16),
// тож видно чернетку й незбережені зміни.
import { useEffect, useRef, useState } from "react";
import { WebView } from "react-native-webview";

import { imageUrl } from "@/lib/image-url";
import { siteUrl } from "@/lib/site-url";
import type { WebsiteContent } from "@/lib/website-api";

export type SiteWebProps = { templateId: string; content: WebsiteContent; weddingDate: string | null };

const LOCAL_UPLOAD = /http:\/\/(localhost|127\.0\.0\.1)(:\d+)?[^"]*/g;

export function SiteWeb({ templateId, content, weddingDate, cover = false }: SiteWebProps & { cover?: boolean }) {
  const ref = useRef<WebView<object>>(null);
  const [loads, setLoads] = useState(0);

  useEffect(() => {
    if (!loads) return;
    const data = JSON.stringify({ templateId, content, weddingDate }).replace(LOCAL_UPLOAD, (url) => imageUrl(url));
    ref.current?.injectJavaScript(`window.fataPreview && window.fataPreview(${data}); true;`);
  }, [loads, templateId, content, weddingDate]);

  return (
    <WebView<object>
      ref={ref}
      source={{ uri: siteUrl(cover ? "/w/preview?cover=1" : "/w/preview") }}
      onMessage={() => setLoads((n) => n + 1)}
      scrollEnabled={!cover}
    />
  );
}
