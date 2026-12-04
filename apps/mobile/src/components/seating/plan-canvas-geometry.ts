// Геометрія полотна плану: «вписати» план у область (mobileFit вебу), межі зсуву при зумі,
// перенос і обрізання імен (у Skia немає CSS ellipsis / line-clamp).

export type Size = { width: number; height: number };
export type Fit = { scale: number; x: number; y: number };

/** Як mobileFit у seating-plan.tsx: весь план у видимій області, не більше 1:1, по центру. */
export function fitView(area: Size, content: Size): Fit {
  if (area.width < 1 || area.height < 1) return { scale: 1, x: 0, y: 0 };
  const scale = Math.min(1, area.width / content.width, area.height / content.height);
  return {
    scale,
    x: (area.width - content.width * scale) / 2,
    y: (area.height - content.height * scale) / 2,
  };
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export function clampZoom(k: number) {
  "worklet";
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));
}

/**
 * Зсув (поверх «вписаного» положення) по одній осі. Менший за область план стоїть по центру;
 * більший — не відʼїжджає так, щоб зʼявилось порожнє поле біля краю.
 */
export function clampPan(pan: number, fitOffset: number, contentScreen: number, area: number) {
  "worklet";
  if (contentScreen <= area) return (area - contentScreen) / 2 - fitOffset;
  const min = area - contentScreen - fitOffset;
  const max = -fitOffset;
  return Math.min(max, Math.max(min, pan));
}

const ELLIPSIS = "…";

/** Обрізає рядок до ширини з «…» (text-overflow: ellipsis). */
export function truncateText(text: string, maxWidth: number, measure: (s: string) => number) {
  if (measure(text) <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid).trimEnd() + ELLIPSIS) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? text.slice(0, lo).trimEnd() + ELLIPSIS : ELLIPSIS;
}

/** Перенос по словах у `maxLines` рядків; останній обрізається з «…» (-webkit-line-clamp). */
export function wrapText(text: string, maxWidth: number, maxLines: number, measure: (s: string) => number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let i = 0;
  while (i < words.length && lines.length < maxLines) {
    let line = words[i];
    i += 1;
    while (i < words.length && measure(`${line} ${words[i]}`) <= maxWidth) {
      line = `${line} ${words[i]}`;
      i += 1;
    }
    lines.push(line);
  }
  if (i < words.length && lines.length > 0) {
    lines[lines.length - 1] = `${lines[lines.length - 1]} ${words.slice(i).join(" ")}`;
  }
  return lines.map((line) => truncateText(line, maxWidth, measure));
}
