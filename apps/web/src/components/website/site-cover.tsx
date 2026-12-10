"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { renderWebsiteTemplate } from "@/components/website-templates";
import { PreviewIframe } from "@/components/website/editor/preview-iframe";
import type { WebsiteContent } from "@/lib/website-api";

type Props = {
  templateId: string;
  content: WebsiteContent;
  weddingDate?: string | null;
  /** Ширина, у якій верстаємо сайт перед зменшенням: 1440 — десктоп, 390 — телефон. */
  siteWidth: number;
  className?: string;
  siteClassName?: string;
};

/** Початок справжнього сайту, зменшений під ширину контейнера (обкладинка, мініатюри тем). */
export function SiteCover({
  templateId,
  content,
  weddingDate,
  siteWidth,
  className,
  siteClassName,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(el.clientWidth / siteWidth || 0.5);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [siteWidth]);

  return (
    <div
      ref={ref}
      className={`site-cover${className ? ` ${className}` : ""}`}
      style={
        { "--site-cover-scale": scale, "--site-cover-w": `${siteWidth}px` } as CSSProperties
      }
      aria-hidden
    >
      <PreviewIframe className="site-cover__frame" scrollable={false}>
        <div className={siteClassName}>
          {renderWebsiteTemplate(templateId, content, { weddingDate })}
        </div>
      </PreviewIframe>
    </div>
  );
}
