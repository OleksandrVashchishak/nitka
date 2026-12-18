import type { Metadata } from "next";
import { DayPlanInvitePage } from "@/components/day-plan/day-plan-invite-page";
import { noIndexRobots } from "@/lib/site";

/** Приватне посилання з токеном — не індексуємо. */
export const metadata: Metadata = {
  title: "Запрошення до плану дня",
  robots: noIndexRobots,
};

export default function Page() {
  return <DayPlanInvitePage />;
}
