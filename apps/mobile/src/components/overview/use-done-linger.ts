// «Доба на огляді»: щойно виконані задачі лишаються в списку 24 год і після перезапуску.
// У вебі — localStorage (`fata-overview-done-linger:<id>`), тут — сховище апки.
// Коли спливає найближчий термін, задача зникає без оновлення екрана.
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getItem, setItem } from "@/lib/storage";

import { nextLingerExpiry, parseDoneLinger, pruneDoneLinger, type DoneLingerMap } from "./overview-tasks";

const EXPIRY_SLACK_MS = 50; // як у вебі: таймер трохи після терміну

function storageKey(weddingId: string) {
  return `fata.overview.done-linger.${weddingId.replace(/[^\w.-]/g, "_")}`;
}

function lingerKey(weddingId: string) {
  return ["overview-done-linger", weddingId] as const;
}

function writeLinger(queryClient: QueryClient, weddingId: string, update: (prev: DoneLingerMap) => DoneLingerMap) {
  const next = pruneDoneLinger(update(queryClient.getQueryData<DoneLingerMap>(lingerKey(weddingId)) ?? {}));
  queryClient.setQueryData(lingerKey(weddingId), next);
  void setItem(storageKey(weddingId), JSON.stringify(next));
}

export function useDoneLinger(weddingId: string) {
  const queryClient = useQueryClient();
  const { data: linger = {} } = useQuery({
    queryKey: lingerKey(weddingId),
    queryFn: async () => parseDoneLinger(await getItem(storageKey(weddingId))),
    staleTime: Infinity,
  });

  const expiresIn = nextLingerExpiry(linger);
  useEffect(() => {
    if (expiresIn === null) return;
    const id = setTimeout(() => writeLinger(queryClient, weddingId, (prev) => prev), expiresIn + EXPIRY_SLACK_MS);
    return () => clearTimeout(id);
  }, [expiresIn, queryClient, weddingId]);

  return {
    linger,
    mark: (taskId: string) => writeLinger(queryClient, weddingId, (prev) => ({ ...prev, [taskId]: Date.now() })),
    clear: (taskId: string) =>
      writeLinger(queryClient, weddingId, (prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      }),
  };
}
