import type { Metadata } from "next";
import { DayPlanSharedPage } from "@/components/day-plan/day-plan-shared-page";
import { noIndexRobots } from "@/lib/site";

/** Приватне посилання з токеном — не індексуємо. */
export const metadata: Metadata = {
  title: "План дня",
  robots: noIndexRobots,
};

export default function Page() {
  return <DayPlanSharedPage />;
}
