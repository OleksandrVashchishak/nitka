// Стартовий огляд без дати: картка «Коли весілля?» у вигляді карток-закликів, «Внести» відкриває пікер.
// Дата зберігається одразу після вибору (як у Профілі), і огляд переходить на відлік днів.
import { WeddingDateField } from "@/components/settings/wedding-date-field";
import { Button } from "@/ui/button";

import { CtaCard } from "./cta-card";

export function WeddingDateCard() {
  return (
    <CtaCard
      icon="dayplan"
      title="Коли весілля?"
      hint="Порахуємо дні й розкладемо задачі"
      testID="overview-add-date"
      action={
        <WeddingDateField
          label=""
          testID="overview-wedding-date"
          renderTrigger={(open) => (
            <Button size="s" tone="ink" testID="overview-wedding-date" onPress={open}>
              Внести
            </Button>
          )}
        />
      }
    />
  );
}
