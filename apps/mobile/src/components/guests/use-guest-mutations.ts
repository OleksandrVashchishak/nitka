// Мутації гостей (крок 1.6): як onSave / confirmDelete / onSetSide у guests-page.tsx —
// після відповіді сервера оновлюємо кеш списку без повторного запиту.
// Помилку мутації тостом показує client-api; тут — лише haptic (DEV-RULES §6).
import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { SavePlan } from "@/components/guests/guest-form";
import { guestsQueryKey } from "@/components/guests/query-keys";
import { parsePartyId } from "@/lib/guest-party";
import { haptics } from "@/lib/haptics";
import {
  createGuest,
  deleteGuest,
  updateGuest,
  type Guest,
  type GuestListResponse,
  type GuestSide,
  type RsvpStatus,
} from "@/lib/guests-api";

function withSaved(prev: GuestListResponse, created: Guest[], touched: Map<string, Guest>): GuestListResponse {
  const countOf = (status: RsvpStatus) => created.filter((g) => g.rsvpStatus === status).length;
  return {
    ...prev,
    guests: [...created.slice().reverse(), ...prev.guests.map((g) => touched.get(g.id) ?? g)],
    stats: {
      ...prev.stats,
      total: prev.stats.total + created.length,
      yes: prev.stats.yes + countOf("YES"),
      no: prev.stats.no + countOf("NO"),
      maybe: prev.stats.maybe + countOf("MAYBE"),
      pending: prev.stats.pending + countOf("PENDING"),
      headcount: prev.stats.headcount + countOf("YES"),
    },
  };
}

export function useGuestMutations() {
  const queryClient = useQueryClient();
  const patch = (fn: (prev: GuestListResponse) => GuestListResponse) =>
    queryClient.setQueryData<GuestListResponse>(guestsQueryKey, (prev) => (prev ? fn(prev) : prev));

  const save = useMutation({
    mutationFn: async (plan: SavePlan) => {
      const created: Guest[] = [];
      const touched = new Map<string, Guest>();
      if (plan.main.id) touched.set(plan.main.id, await updateGuest(plan.main.id, plan.main.body));
      else created.push(await createGuest(plan.main.body));
      for (const extra of plan.extras) {
        if (extra.id) {
          const saved = await updateGuest(extra.id, extra.body);
          touched.set(saved.id, saved);
        } else {
          created.push(await createGuest(extra.body));
        }
      }
      for (const item of plan.detach) {
        const saved = await updateGuest(item.id, item.body);
        touched.set(saved.id, saved);
      }
      return { created, touched, editing: Boolean(plan.main.id), names: plan.names };
    },
    onSuccess: ({ created, touched, editing, names }) => {
      patch((prev) => withSaved(prev, created, touched));
      haptics.success();
    },
    onError: () => haptics.error(),
  });

  const remove = useMutation({
    mutationFn: (guest: Guest) => deleteGuest(guest.id).then(() => guest),
    onSuccess: (guest) => {
      haptics.warning();
      patch((prev) => ({
        ...prev,
        guests: prev.guests.filter((g) => g.id !== guest.id),
        stats: { ...prev.stats, total: Math.max(0, prev.stats.total - 1) },
      }));
    },
    onError: () => haptics.error(),
  });

  // Сторона міняється для всієї родини (партія: гість, його +1 і діти).
  const setSide = useMutation({
    mutationFn: async ({ guest, side }: { guest: Guest; side: GuestSide }) => {
      const partyId = parsePartyId(guest.notes);
      const cached = queryClient.getQueryData<GuestListResponse>(guestsQueryKey);
      const members = partyId ? (cached?.guests ?? []).filter((g) => parsePartyId(g.notes) === partyId) : [];
      const targets = members.some((g) => g.id === guest.id) ? members : [guest];
      return Promise.all(targets.map((g) => updateGuest(g.id, { name: g.name, side })));
    },
    onSuccess: (updated) => {
      const byId = new Map(updated.map((g) => [g.id, g]));
      patch((prev) => ({ ...prev, guests: prev.guests.map((g) => byId.get(g.id) ?? g) }));
    },
    onError: () => haptics.error(),
  });

  return { save, remove, setSide };
}
