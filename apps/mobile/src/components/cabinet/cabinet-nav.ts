// Пункти навігації кабінету: як BOTTOM_TABS у cabinet-bottom-nav.tsx і
// MORE_LINKS у cabinet-more-menu.tsx вебу (ті самі тексти й іконки).
import type { Href } from "expo-router";

import type { CabinetNavIconName } from "@/icons/cabinet-nav-icon";

export type CabinetTab = {
  /** Ім'я маршруту в src/app/(cabinet)/(tabs) */
  route: "index" | "checklist" | "guests" | "budget";
  label: string;
  icon: CabinetNavIconName;
};

export const CABINET_TABS: readonly CabinetTab[] = [
  { route: "index", label: "Огляд", icon: "overview" },
  { route: "checklist", label: "Завдання", icon: "tasks" },
  { route: "guests", label: "Гості", icon: "guests" },
  { route: "budget", label: "Бюджет", icon: "budget" },
];

export type MoreLink = {
  href: Href;
  label: string;
  icon: CabinetNavIconName;
  /** Службовий пункт: у «Ще» стоїть окремо під лінією, тихішим стилем */
  service?: true;
};

export const MORE_LINKS: readonly MoreLink[] = [
  { href: "/my-vendors", label: "Підрядники", icon: "vendors" },
  { href: "/website", label: "Сайт-запрошення", icon: "website" },
  { href: "/seating", label: "Розсадка", icon: "seating" },
  { href: "/day-plan", label: "План дня", icon: "dayplan" },
  { href: "/inspiration", label: "Дошка натхнення", icon: "board" },
  { href: "/settings", label: "Налаштування", icon: "settings", service: true },
  { href: "/support", label: "Підтримка", icon: "support", service: true },
  { href: "/feedback", label: "Відгуки та пропозиції", icon: "feedback", service: true },
];
