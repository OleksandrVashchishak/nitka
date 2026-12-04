// «Зберегти PDF» розсадки й іменних карток. У вебі — window.print() з друковими стилями,
// в апці — expo-print з HTML у файл кешу і системне «Поділитися» (як «Експорт даних»).
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { planPrintBounds, type PlanTable } from "@/lib/seating-plan";

import { renderPlanPng, type PlanCanvasProps, type PlanFonts } from "./seating-plan-canvas";

const PDF_TYPE = "application/pdf";
/** CSS-піксель у друці WebKit — 0.75 пункта (96 px = 72 pt). */
const PX_TO_PT = 0.75;

export function pdfFileName(base: string, now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `fata-${base}-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.pdf`;
}

/** HTML → PDF розміром `page` (пункти) → «Поділитися». */
export async function sharePdf(html: string, page: { width: number; height: number }, base: string, title: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Поділитися файлом на цьому пристрої не можна");
  const printed = await Print.printToFileAsync({ html, width: page.width, height: page.height, margins: { left: 0, top: 0, right: 0, bottom: 0 } });
  // printToFileAsync дає випадкове ім'я — копіюємо у файл з людською назвою.
  const target = new File(Paths.cache, pdfFileName(base));
  if (target.exists) target.delete();
  new File(printed.uri).move(target);
  await Sharing.shareAsync(target.uri, { mimeType: PDF_TYPE, dialogTitle: title, UTI: "com.adobe.pdf" });
}

/** Сторінка PDF плану: картинка плану на всю сторінку розміром з план (як @page у printCanvas вебу). */
export function planPdfHtml(png: string, size: { width: number; height: number }) {
  return (
    '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
    `@page{size:${size.width}px ${size.height}px;margin:0}html,body{margin:0;padding:0;background:#fff}` +
    `img{display:block;width:${size.width}px;height:${size.height}px}` +
    `</style></head><body><img src="data:image/png;base64,${png}"></body></html>`
  );
}

/** «Зберегти PDF» плану (порожній план відсікає виклик — тост, як у вебі). */
export async function sharePlanPdf(
  input: Pick<PlanCanvasProps, "guestMap" | "colorOf" | "chairKidsOf"> & { tables: PlanTable[] },
  fonts: PlanFonts,
) {
  const bounds = planPrintBounds(input.tables);
  const png = renderPlanPng(input, fonts, bounds);
  if (!png) throw new Error("Не вдалося зберегти PDF");
  await sharePdf(
    planPdfHtml(png, bounds),
    { width: bounds.width * PX_TO_PT, height: bounds.height * PX_TO_PT },
    "seating-plan",
    "План розсадки (PDF)",
  );
}
