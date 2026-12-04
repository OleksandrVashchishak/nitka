// Іменні картки рядком HTML — та сама розмітка, що в NameCardSheet / NameCardThumb
// (components/name-cards-design.tsx). Потрібна апці: прев’ю у WebView і PDF через expo-print
// не вміють рендерити JSX вебу. Збіг розмітки стереже name-cards-html.test.tsx.
import { NAME_CARDS_PER_PAGE, type NameCardDesignId } from "@/lib/name-cards";

export type NameCardDates = { short: string; long: string };

const OLIVE_BRANCH = "/name-cards/olive-branch.png";
const SPARK_PATH =
  "M6 0c.35 3.2 1.8 4.65 5 5v2c-3.2.35-4.65 1.8-5 5H6c-.35-3.2-1.8-4.65-5-5V5c3.2-.35 4.65-1.8 5-5Z";

/** Дизайни, де лист має лінію згину (простий — без неї). */
const FOLDED: ReadonlySet<NameCardDesignId> = new Set(["minimal", "modern", "elegant", "botanical", "magazine"]);

/** Екранування тексту так само, як у React (renderToStaticMarkup). */
export function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

/** «Марія Левченко» → ["Марія", "Левченко"]; одне слово → [слово, ""]. */
export function splitName(name: string): [string, string] {
  const parts = name.trim().split(/\s+/);
  return [parts[0] ?? "", parts.slice(1).join(" ")];
}

function span(cls: string, text: string) {
  return `<span class="${cls}">${escapeHtml(text)}</span>`;
}

/**
 * Лице однієї картки. `assetBase` — початок адреси картинок (у вебі "", в апці — адреса сайту).
 */
export function nameCardFaceHtml(
  name: string,
  designId: NameCardDesignId,
  dates: NameCardDates,
  prefix: string,
  assetBase = "",
) {
  const face = (inner: string) => `<span class="${prefix}face">${inner}</span>`;
  if (designId === "minimal") {
    return face(
      span(`${prefix}greet`, "вітаємо") +
        span(`${prefix}name`, name.toUpperCase()) +
        (dates.short ? span(`${prefix}date`, dates.short) : ""),
    );
  }
  if (designId === "modern") {
    const [first, rest] = splitName(name);
    const spark = `<svg class="${prefix}spark" viewBox="0 0 12 12" aria-hidden="true"><path d="${SPARK_PATH}" fill="currentColor"></path></svg>`;
    return face(
      span(`${prefix}name`, first.toUpperCase()) + (rest ? spark + span(`${prefix}name`, rest.toUpperCase()) : ""),
    );
  }
  if (designId === "botanical") {
    const img = `<img class="${prefix}branch" src="${assetBase}${OLIVE_BRANCH}" alt="" draggable="false"/>`;
    return face(img + span(`${prefix}first`, name) + (dates.long ? span(`${prefix}date`, dates.long.toUpperCase()) : ""));
  }
  if (designId === "magazine") {
    const [first, rest] = splitName(name);
    return face(span(`${prefix}line`, first.toUpperCase()) + (rest ? span(`${prefix}line`, rest.toUpperCase()) : ""));
  }
  if (designId === "elegant") {
    const [first, rest] = splitName(name);
    const names = `<span class="${prefix}names">${span(`${prefix}first`, first)}${
      rest ? span(`${prefix}last`, rest.toUpperCase()) : ""
    }</span>`;
    return face(names + (dates.long ? span(`${prefix}date`, dates.long.toUpperCase()) : ""));
  }
  return span(`${prefix}name`, name.toUpperCase());
}

/** Лист A4 на 8 карток (NameCardSheet). */
export function nameCardSheetHtml(
  names: string[],
  designId: NameCardDesignId,
  dates: NameCardDates,
  { forPrint = false, assetBase = "" }: { forPrint?: boolean; assetBase?: string } = {},
) {
  const cells = Array.from({ length: NAME_CARDS_PER_PAGE }, (_, i) => names[i] ?? "")
    .map(
      (name) =>
        `<div class="name-cards-sheet__cell">${
          FOLDED.has(designId) ? `<span class="name-cards-sheet__fold" aria-hidden="true"></span>` : ""
        }${name ? nameCardFaceHtml(name, designId, dates, "name-cards-sheet__", assetBase) : ""}</div>`,
    )
    .join("");
  return `<div class="name-cards-sheet name-cards-sheet--${designId}${forPrint ? " name-cards-sheet--print" : ""}">${cells}</div>`;
}

/** Мініатюра дизайну в списку (NameCardThumb для готового дизайну). */
export function nameCardThumbHtml(name: string, designId: NameCardDesignId, dates: NameCardDates, assetBase = "") {
  return `<div class="name-cards-editor__thumb-card name-cards-editor__thumb-card--${designId}"><span class="name-cards-editor__thumb-rule" aria-hidden="true"></span>${nameCardFaceHtml(
    name || "Марія Левченко",
    designId,
    dates,
    "name-cards-editor__thumb-",
    assetBase,
  )}</div>`;
}
