"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { analyticsPath, isAnalyticsExcluded } from "@/lib/analytics-path";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type Gtag = (...args: unknown[]) => void;
type GaWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

/**
 * Черга gtag: команди лягають у dataLayer, gtag.js підхопить їх, коли завантажиться,
 * тож перший перегляд не губиться. Ініціалізація — один раз.
 */
function getGtag(id: string): Gtag {
  const w = window as GaWindow;
  if (!w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function gtag() {
      // gtag.js чекає саме обʼєкт arguments
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag("js", new Date());
    w.gtag("config", id, { send_page_view: false });
  }
  return w.gtag;
}

/** Посилання з нашого сайту теж чистимо — у попередній сторінці міг бути токен. */
function cleanReferrer() {
  const ref = document.referrer;
  if (!ref) return undefined;
  try {
    const url = new URL(ref);
    if (url.origin !== window.location.origin) return url.origin + "/";
    return url.origin + analyticsPath(url.pathname);
  } catch {
    return undefined;
  }
}

/**
 * Google Analytics 4 (`NEXT_PUBLIC_GA_ID`, без нього нічого не рендерить).
 * Автоматичні перегляди вимкнено (`send_page_view: false`, у потоці GA вимкнено
 * й «Page changes based on browser history events»): page_view шлемо самі з
 * очищеним шляхом — без query і токенів (`analytics-path.ts`), адмінку не рахуємо.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GA_ID || !pathname) return;
    const gtag = getGtag(GA_ID);
    const path = analyticsPath(pathname);
    const pageLocation = window.location.origin + path;
    // Для всіх подальших подій (скрол, кліки) — теж очищена адреса.
    gtag("set", { page_location: pageLocation, page_referrer: cleanReferrer() });
    if (isAnalyticsExcluded(pathname)) return;
    gtag("event", "page_view", {
      page_location: pageLocation,
      page_path: path,
      page_title: document.title,
    });
  }, [pathname]);

  if (!GA_ID) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
