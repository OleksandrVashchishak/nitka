// Ключі запитів Огляду. Весілля — спільний ключ з hooks/use-couple-names.ts.
import { weddingQueryKey } from "@/hooks/use-couple-names";

export const overviewKeys = {
  wedding: weddingQueryKey,
  insights: ["wedding", "me", "insights"] as const,
  pipeline: ["vendors", "pipeline"] as const,
  budget: ["budget"] as const,
  dayPlan: ["day-plan"] as const,
};
