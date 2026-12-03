// Окремо від overviewKeys.dayPlan (["day-plan"]): Огляд при помилці кладе в кеш
// порожній план, а сторінка не має сприйняти це як «плану немає» й перезаписати його.
export const dayPlanKeys = {
  page: ["day-plan", "page"] as const,
};
