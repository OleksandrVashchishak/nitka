// Посилання сповіщень приходять з API як шляхи вебу (`ROUTES` у notification-catalog.ts):
// «/checklist?due=this_week», «/settings?tab=profile»… Тут — куди це веде в апці.
// Параметри вебу (фільтри, вкладки) апка поки не читає, тож лишається сам розділ.
import type { Href } from "expo-router";

import { MORE_LINKS } from "@/components/cabinet/cabinet-nav";

const TABS = new Set(["/checklist", "/guests", "/budget"]);
const SECTIONS = new Set(MORE_LINKS.map((link) => String(link.href)));

export function notificationRoute(href: string): Href {
  const [rawPath = "", query = ""] = href.split("?");
  const path = rawPath.replace(/\/+$/, "") || "/";

  // Без URLSearchParams: у RN він неповний
  if (path === "/checklist" && /(^|&)smart=1(&|$)/.test(query)) return "/smart-planning";
  if (TABS.has(path)) return path as Href;
  // Підрозділи Налаштувань — окремі екрани (крок 2.6): «/settings?tab=profile» → «/settings/profile»
  const settingsTab = path === "/settings" ? /(^|&)tab=(profile|security|notifications)(&|$)/.exec(query)?.[2] : undefined;
  if (settingsTab) return `/settings/${settingsTab}` as Href;
  // «/website/edit» — редактор сайту живе у вебі; в апці — розділ «Сайт-запрошення»
  const section = `/${path.split("/")[1] ?? ""}`;
  if (SECTIONS.has(section)) return section as Href;
  return "/";
}
