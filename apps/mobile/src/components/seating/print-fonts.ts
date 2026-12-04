// Шрифти для PDF іменних карток. expo-print знімає сторінку одразу на подію load, а веб-шрифти
// до того не встигають застосуватися — у PDF були б системні. Тому беремо CSS Google Fonts
// лише з потрібними літерами (`text=`) і додаємо <link rel="preload"> на кожен файл шрифту:
// preload затримує load, і до знімка шрифти вже в кеші.
const FONT_URL = /url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)\s*format\('([a-z0-9]+)'\)/g;
const MIME: Record<string, string> = { truetype: "font/ttf", woff2: "font/woff2", woff: "font/woff", opentype: "font/otf" };

/** Розмітка для <head>: preload файлів шрифтів і @font-face. `cssUrl` — адреса Google Fonts css2. */
export async function printFontsHead(cssUrl: string, glyphs: string) {
  const response = await fetch(`${cssUrl}&text=${encodeURIComponent(glyphs)}`);
  if (!response.ok) throw new Error("Не вдалося завантажити шрифти");
  const css = await response.text();
  const preloads = Array.from(
    css.matchAll(FONT_URL),
    ([, url = "", format = ""]) =>
      `<link rel="preload" as="font" type="${MIME[format] ?? "font/ttf"}" crossorigin href="${url.replace(/&/g, "&amp;")}">`,
  );
  return `${preloads.join("")}<style>${css}</style>`;
}
