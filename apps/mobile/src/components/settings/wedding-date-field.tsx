// Поле «Дата весілля» — з settings-personal-card.tsx вебу, у картці «Особисті дані» Профілю.
// Зберігається одразу після вибору, як onBlur у вебі.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { weddingQueryKey } from "@/hooks/use-couple-names";
import { getMyWedding, upsertWedding, type Wedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";
import { toast } from "@/lib/toast";
import { knownWeddingDate, weddingDatePayload } from "@/lib/wedding-date";
import { DateInput, type DateInputProps } from "@/ui/date-input";

type Props = { label?: string; testID?: string; renderTrigger?: DateInputProps["renderTrigger"] };

export function WeddingDateField({ label = "Дата весілля", testID = "settings-wedding-date", renderTrigger }: Props) {
  const queryClient = useQueryClient();
  const { data: wedding } = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
  const save = useMutation({
    mutationFn: (input: { wedding: Wedding; date: string }) => upsertWedding(weddingDatePayload(input.wedding, input.date)),
    onSuccess: (updated) => {
      queryClient.setQueryData<Wedding | null>(weddingQueryKey, updated);
      haptics.success();
      toast.success("Дату збережено");
    },
    onError: () => haptics.error(), // тост помилки показує client-api
  });

  if (!wedding) return null;
  const saved = knownWeddingDate(wedding)?.slice(0, 10) ?? "";

  return (
    <DateInput
      label={label || undefined}
      testID={testID}
      renderTrigger={renderTrigger}
      value={save.isPending ? save.variables.date : saved}
      disabled={save.isPending}
      onChange={(date) => {
        if (date !== saved) save.mutate({ wedding, date });
      }}
    />
  );
}
