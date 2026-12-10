// Стан плану розсадки (seating-plan.tsx вебу): столи з місцями, «відомі» гості, авто-збереження.
// Логіка — спільна з вебом (@/lib/seating-plan). Ефекти вебу «нові гості» і «видалені гості»
// тут — оновлення стану під час рендера, коли змінився список гостей.
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Guest } from "@/lib/guests-api";
import { saveSeatingPlan, type SeatingDraftPayload, type SeatingMineResponse, type SeatingPlanPayload } from "@/lib/seating-api";
import { highChairHosts } from "@/lib/seating-guests";
import {
  coupleGuests,
  dropMissingGuests,
  flattenPlanGuests,
  hydratePlan,
  planPayload,
  seatNewGuests,
  type PlanFlatGuest,
  type PlanTable,
} from "@/lib/seating-plan";
import { toast } from "@/lib/toast";

import { seatingQueryKey } from "./use-seating";

const SAVE_DELAY = 500;
const RETRY_DELAY = 5000;

type PlanState = {
  tables: PlanTable[];
  known: Set<string>;
  /** Список, з яким стан узгоджено: новий список → досаджуємо нових і прибираємо видалених. */
  seatable: PlanFlatGuest[];
};

type Args = {
  guests: Guest[];
  draft: SeatingDraftPayload;
  initialPlan: SeatingPlanPayload | null;
  partnerOneName: string;
  partnerTwoName: string;
};

export function useSeatingPlan({ guests, draft, initialPlan, partnerOneName, partnerTwoName }: Args) {
  const queryClient = useQueryClient();
  const flat = useMemo(
    () => [...coupleGuests(partnerOneName, partnerTwoName), ...flattenPlanGuests(guests)],
    [guests, partnerOneName, partnerTwoName],
  );
  const detachedKeys = useMemo(() => new Set(draft.guests.detachedKeys ?? []), [draft.guests.detachedKeys]);
  /** Діти в дитячому кріслі: місця не займають, крісельце біля дорослого. */
  const chairHost = useMemo(() => highChairHosts(flat, (g) => g.clusterKey, detachedKeys), [flat, detachedKeys]);
  const seatable = useMemo(() => flat.filter((g) => !chairHost.has(g.key)), [flat, chairHost]);

  const [state, setState] = useState<PlanState>(() => ({
    ...hydratePlan(initialPlan, flat, seatable, draft),
    seatable,
  }));
  if (state.seatable !== seatable) {
    const known = new Set(state.known);
    const tables = dropMissingGuests(seatNewGuests(state.tables, flat, seatable, draft.guests, known), seatable);
    setState({ tables, known, seatable });
  }

  const [saveFailed, setSaveFailed] = useState(false);
  const [saveRetry, setSaveRetry] = useState(0);
  const failedRef = useRef(false);
  const latest = useRef({ known: state.known, flat });
  useEffect(() => {
    latest.current = { known: state.known, flat };
  });

  const { tables } = state;
  /** План, що чекає на збереження (затримка ще не минула). Вихід з екрана — зберігаємо одразу. */
  const pending = useRef<PlanTable[] | null>(null);
  const writeCache = useCallback(
    (payload: SeatingPlanPayload) =>
      // Кеш теж тримаємо свіжим: повернення на екран не відкотить план до старої версії.
      queryClient.setQueryData<SeatingMineResponse>(seatingQueryKey, (prev) => (prev ? { ...prev, plan: payload } : prev)),
    [queryClient],
  );
  useEffect(
    () => () => {
      if (!pending.current) return;
      const payload = planPayload(pending.current, new Set(latest.current.known), latest.current.flat);
      writeCache(payload);
      saveSeatingPlan(payload).catch(() => toast.error("Не вдалося зберегти розсадку"));
    },
    [writeCache],
  );
  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    pending.current = tables;
    const timer = setTimeout(() => {
      pending.current = null;
      const payload = planPayload(tables, new Set(latest.current.known), latest.current.flat);
      saveSeatingPlan(payload)
        .then(() => {
          failedRef.current = false;
          setSaveFailed(false);
          writeCache(payload);
        })
        .catch(() => {
          if (!failedRef.current) toast.error("Не вдалося зберегти розсадку. Пробуємо ще раз…");
          failedRef.current = true;
          setSaveFailed(true);
          retryTimer = setTimeout(() => setSaveRetry((n) => n + 1), RETRY_DELAY);
        });
    }, SAVE_DELAY);
    return () => {
      clearTimeout(timer);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [tables, saveRetry, writeCache]);

  /** Зміна столів (посадка, перетягування) — далі авто-збереження. */
  const setTables = useCallback(
    (update: (tables: PlanTable[]) => PlanTable[]) => setState((cur) => ({ ...cur, tables: update(cur.tables) })),
    [],
  );

  return { flat, tables, setTables, chairHost, detachedKeys, saveFailed };
}
