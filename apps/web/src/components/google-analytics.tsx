"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { analyticsPath, canLoadAnalytics, isAnalyticsExcluded } from "@/lib/analytics-path";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

type Gtag = (...args: unknown[]) => void;
type GaWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag };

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

/** Завантажує gtag.js. Перший перегляд тег надішле сам — з поточною (чистою) адресою. */
function loadGtag(id: string, pageLocation: string) {
  const w = window as GaWindow;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function gtag() {
    // gtag.js чекає саме обʼєкт arguments
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  w.gtag("js", new Date());
  w.gtag("set", { page_location: pageLocation, page_referrer: cleanReferrer() });
  w.gtag("config", id);
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/**
 * Google Analytics 4 (`NEXT_PUBLIC_GA_ID`, без нього нічого не робить).
 * Тег при завантаженні шле перегляд із повним URL, тому вантажимо його лише на чистій
 * адресі (`canLoadAnalytics`: без токенів у шляху, секретів у query, не адмінка).
 * Переходи всередині сайту шлемо самі з очищеним шляхом — у потоці GA вимкнено
 * «Page changes based on browser history events».
 */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!GA_ID || !pathname) return;
    const w = window as GaWindow;
    const path = analyticsPath(pathname);
    const pageLocation = window.location.origin + path;

    if (!w.gtag) {
      if (canLoadAnalytics(pathname, window.location.search)) loadGtag(GA_ID, pageLocation);
      return;
    }

    // Для всіх подальших подій (скрол, кліки) — очищена адреса.
    w.gtag("set", { page_location: pageLocation });
    if (isAnalyticsExcluded(pathname)) return;
    w.gtag("event", "page_view", {
      page_location: pageLocation,
      page_path: path,
      page_title: document.title,
    });
  }, [pathname]);

  return null;
}
