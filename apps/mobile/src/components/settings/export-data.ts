// «Експорт даних» (settings-export.ts вебу): у вебі файл завантажується, в апці —
// пишемо його в кеш і відкриваємо системне «Поділитися» (зберегти у Файли, надіслати…).
// CSV будують ті самі функції вебу; PDF плану дня — expo-print з HTML (у вебі canvas → JPEG → PDF).
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { getBudget } from "@/lib/budget-api";
import { fetchDayPlan, formatDayPlanDate } from "@/lib/day-plan";
import { getMyWedding } from "@/lib/dashboard-api";
import { getGuestList } from "@/lib/guests-api";
import { knownWeddingDate } from "@/lib/known-wedding-date";
import { budgetToCsv, guestsToCsv } from "@/lib/settings-export";

import { dayPlanHtml, exportFileName, type ExportId } from "./settings";

const CSV_TYPE = "text/csv";
const PDF_TYPE = "application/pdf";

async function share(uri: string, mimeType: string, title: string) {
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: title, UTI: mimeType === PDF_TYPE ? "com.adobe.pdf" : "public.comma-separated-values-text" });
}

function writeCache(name: string, contents: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(contents);
  return file;
}

async function exportCsv(id: "guests" | "budget") {
  if (id === "guests") {
    const data = await getGuestList();
    const file = writeCache(exportFileName(id), guestsToCsv(data.guests));
    await share(file.uri, CSV_TYPE, "Гості (CSV)");
    return data.guests.length;
  }
  const data = await getBudget();
  const file = writeCache(exportFileName(id), budgetToCsv(data.items, data.summary));
  await share(file.uri, CSV_TYPE, "Бюджет (XLS)");
  return data.items.length;
}

async function exportDayPlan() {
  const [plan, wedding] = await Promise.all([fetchDayPlan(), getMyWedding().catch(() => null)]);
  const events = plan.events ?? [];
  const html = dayPlanHtml(formatDayPlanDate(wedding ? knownWeddingDate(wedding) : null), events);
  const printed = await Print.printToFileAsync({ html });
  // printToFileAsync дає випадкове ім'я — копіюємо у файл з людською назвою.
  const target = new File(Paths.cache, exportFileName("dayplan"));
  if (target.exists) target.delete();
  new File(printed.uri).move(target);
  await share(target.uri, PDF_TYPE, "План дня (PDF)");
  return events.length;
}

/** Готує файл і відкриває «Поділитися». Повертає кількість записів. */
export async function runExport(id: ExportId) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Поділитися файлом на цьому пристрої не можна");
  return id === "dayplan" ? exportDayPlan() : exportCsv(id);
}
