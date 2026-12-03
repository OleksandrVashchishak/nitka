import type { Metadata, Viewport } from "next";
import { SitePreview } from "@/components/wedding-site/site-preview";

type Props = {
  searchParams: Promise<{ cover?: string }>;
};

export const metadata: Metadata = {
  title: "Превʼю сайту",
  robots: { index: false, follow: false },
};

/** Обкладинка дашборда — десктопна верстка, зменшена під ширину (як у вебі). */
export async function generateViewport({ searchParams }: Props): Promise<Viewport> {
  const { cover } = await searchParams;
  return cover
    ? { width: 1440, initialScale: undefined }
    : { width: "device-width", initialScale: 1 };
}

/** Превʼю для мобільної апки: дані приходять із WebView, API не викликається. */
export default async function WebsitePreviewPage({ searchParams }: Props) {
  const { cover } = await searchParams;
  return <SitePreview cover={Boolean(cover)} />;
}
