"use client";

import { useEffect, useState } from "react";
import { renderWebsiteTemplate } from "@/components/website-templates";
import type { WebsiteContent } from "@/lib/website-api";

type PreviewData = {
  templateId: string;
  content: WebsiteContent;
  weddingDate: string | null;
};

type PreviewWindow = Window & {
  fataPreview?: (data: PreviewData) => void;
  ReactNativeWebView?: { postMessage: (message: string) => void };
};

/** Малює шаблон із даних, які апка передає викликом window.fataPreview(...). */
export function SitePreview({ cover }: { cover: boolean }) {
  const [data, setData] = useState<PreviewData | null>(null);

  useEffect(() => {
    const host = window as PreviewWindow;
    host.fataPreview = setData;
    host.ReactNativeWebView?.postMessage("ready");
    return () => {
      delete host.fataPreview;
    };
  }, []);

  if (!data) return null;

  return (
    <>
      {cover ? (
        <style>{".wsite-hero{height:900px;max-height:900px}"}</style>
      ) : null}
      {renderWebsiteTemplate(data.templateId, data.content, {
        weddingDate: data.weddingDate,
      })}
    </>
  );
}
