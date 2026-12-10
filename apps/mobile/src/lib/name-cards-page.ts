// Сторінки іменних карток для WebView (мініатюра, прев’ю) і для PDF (expo-print).
// Розмітка — спільна з вебом (@/lib/name-cards-html), стилі — скомпільований name-cards.scss.
// Шрифти вебу (next/font) тут підставляємо змінними; Oranienbaum і Great Vibes — з Google Fonts,
// оливкова гілка «Ботанічного» — з сайту (public/ вебу).
import { chunkNames, type NameCardDesignId } from "@/lib/name-cards";
import { escapeHtml, nameCardSheetHtml, nameCardThumbHtml, type NameCardDates } from "@/lib/name-cards-html";
import { siteUrl } from "@/lib/site-url";

import { NAME_CARDS_CSS } from "./name-cards-css";

/** A4 альбомна в пунктах (297 × 210 мм; expo-print міряє сторінку в пунктах). */
export const A4_LANDSCAPE = { width: 841.89, height: 595.28 } as const;

export const NAME_CARDS_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300..700;1,300..700" +
  "&family=Great+Vibes&family=Montserrat:ital,wght@0,400..700;1,400..700&family=Oranienbaum&display=block";

// Змінні шрифтів, які у вебі ставить next/font (fonts.ts, _montserrat.scss).
const ROOT_CSS =
  ':root{--font-sans:"Montserrat",Arial,sans-serif;--font-script:"Cormorant Garamond";' +
  '--font-oranienbaum:"Oranienbaum";--font-great-vibes:"Great Vibes";--font-akzidenz:sans-serif}' +
  "html,body{margin:0;padding:0;-webkit-text-size-adjust:100%}";

/** `fontsHead` — готова розмітка шрифтів (для PDF); без неї — посилання на Google Fonts. */
function documentHtml(body: string, { bodyClass = "", extraCss = "", fontsHead = "" } = {}) {
  const fonts = fontsHead || `<link rel="stylesheet" href="${NAME_CARDS_FONTS_URL}">`;
  return (
    '<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">' +
    `${fonts}<style>${ROOT_CSS}${NAME_CARDS_CSS}${extraCss}</style></head>` +
    `<body${bodyClass ? ` class="${bodyClass}"` : ""}>${body}</body></html>`
  );
}

const assetBase = () => siteUrl();

/** Мініатюра дизайну (.name-cards-editor__thumb на мобілці вебу, 474px заввишки). */
export function nameCardThumbPage(name: string, designId: NameCardDesignId, dates: NameCardDates) {
  return documentHtml(
    `<div class="name-cards-print"><div class="name-cards-editor__thumb">${nameCardThumbHtml(name, designId, dates, assetBase())}</div></div>`,
    { extraCss: "body{background:#fff}.name-cards-print{display:block}" },
  );
}

/**
 * Мініатюра в «віртуальному» розмірі мобілки вебу: складена картка 474px заввишки, верхня
 * половина — звороток, нижня — лицьова частина з іменем. Екран показує лише нижню половину.
 */
export const NAME_CARD_THUMB = { width: 330, height: 474 } as const;

/**
 * Мініатюра, вписана в WebView шириною `frameWidth`: верстка на NAME_CARD_THUMB.width,
 * масштаб — CSS zoom, тож текст лишається чітким на будь-якому розмірі.
 */
export function nameCardFrontPage(name: string, designId: NameCardDesignId, dates: NameCardDates, frameWidth: number) {
  const zoom = frameWidth > 0 ? frameWidth / NAME_CARD_THUMB.width : 1;
  return documentHtml(
    `<div class="name-cards-print"><div class="name-cards-editor__thumb">${nameCardThumbHtml(name, designId, dates, assetBase())}</div></div>`,
    {
      extraCss:
        `html{zoom:${zoom.toFixed(4)}}body{background:#fff;overflow:hidden}.name-cards-print{display:block}` +
        ".name-cards-print .name-cards-editor__thumb{border-radius:0}",
    },
  );
}

/** Прев’ю дизайну («Подивитись»): «Формат для друку - A4», перший лист і «+N сторінок…». */
export function nameCardPreviewPage(names: string[], designId: NameCardDesignId, dates: NameCardDates, extraLabel: string | null) {
  const more = extraLabel ? `<p class="name-cards-editor__more">${escapeHtml(extraLabel)}</p>` : "";
  return documentHtml(
    '<div class="name-cards-print"><div class="name-cards-editor__preview">' +
      '<p class="name-cards-editor__format">Формат для друку - A4</p>' +
      `<div class="name-cards-editor__stage">${nameCardSheetHtml(names, designId, dates, { assetBase: assetBase() })}</div>` +
      `${more}</div></div>`,
    {
      // На мобілці вебу прев’ю — на весь екран під шапкою (.is-mobile-preview); знизу місце під кнопку.
      extraCss:
        "body{background:#ececee}.name-cards-print{display:block}" +
        ".name-cards-print .name-cards-editor__preview{display:flex;box-sizing:border-box;min-height:100vh;padding:12px 16px 100px}",
    },
  );
}

/** Усі літери, які будуть на картках (і великі, і малі) — для підмножини шрифтів (`text=`). */
export function nameCardsGlyphs(names: string[], dates: NameCardDates) {
  const text = [...names, dates.short, dates.long, "вітаємо"].join(" ");
  return Array.from(new Set(`${text}${text.toUpperCase()}${text.toLowerCase()}`)).sort().join("");
}

/**
 * PDF: усі гості, по 8 карток на лист A4 (body.is-name-cards-print — друкові стилі вебу).
 * `fontsHead` — шрифти з preload (printFontsHead): expo-print друкує одразу після load,
 * і без preload у PDF потрапили б системні шрифти.
 */
export function nameCardPrintPage(names: string[], designId: NameCardDesignId, dates: NameCardDates, fontsHead: string) {
  const sheets = chunkNames(names)
    .map((page) => nameCardSheetHtml(page, designId, dates, { forPrint: true, assetBase: assetBase() }))
    .join("");
  return documentHtml(`<div class="name-cards-print">${sheets}</div>`, {
    bodyClass: "is-name-cards-print",
    fontsHead,
    // 210 мм у пікселях трохи більші за висоту сторінки в пунктах — без запасу кожен лист
    // переливається на наступну сторінку.
    extraCss: "body.is-name-cards-print .name-cards-sheet--print{height:calc(210mm - 1px)!important}",
  });
}
