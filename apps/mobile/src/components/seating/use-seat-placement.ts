// Посадка гостя на місце (seatFromPicker / commitPlacement вебу): ланцюжок сідає поруч,
// обмін і витіснення — з тостом; не вміщається ланцюжок — конфлікт («Що робимо?»).
// Правила — у спільних @/lib/seating-place і @/lib/seating-plan.
import { useCallback, useState } from "react";

import { placeGuest, type PlaceOutcome } from "@/lib/seating-place";
import {
  chainMates,
  placeFreeingUnit,
  type PlanFlatGuest,
  type PlanTable,
  type SeatAt,
  type SeatConflict,
} from "@/lib/seating-plan";
import { toast } from "@/lib/toast";

type Args = {
  flat: PlanFlatGuest[];
  guestMap: Map<string, PlanFlatGuest>;
  tables: PlanTable[];
  setTables: (update: (tables: PlanTable[]) => PlanTable[]) => void;
  seatOf: Map<string, SeatAt>;
  detachedKeys: Set<string>;
  chairHost: Map<string, string>;
};

export function useSeatPlacement({ flat, guestMap, tables, setTables, seatOf, detachedKeys, chairHost }: Args) {
  const [conflict, setConflict] = useState<SeatConflict | null>(null);

  const matesOf = useCallback(
    (key: string) => chainMates(key, { flat, guestMap, tables, seatOf, detachedKeys, chairHost }),
    [flat, guestMap, tables, seatOf, detachedKeys, chairHost],
  );
  const guestName = (key: string) => guestMap.get(key)?.name ?? "Гість";

  function commit(outcome: PlaceOutcome<PlanTable>, guestKey: string) {
    if (outcome.status !== "placed") return;
    setTables(() => outcome.tables);
    if (outcome.swappedWith) {
      toast.info(`${guestName(guestKey)} і ${guestName(outcome.swappedWith)} помінялися місцями`);
    } else if (outcome.evicted) {
      toast.info(`${guestName(outcome.evicted)} тепер без місця`);
    }
    if (outcome.leftOut.length) toast.info(`Без місця: ${outcome.leftOut.map(guestName).join(", ")}`);
  }

  /** Посадити гостя (з ланцюжком) на місце. false — ланцюжок не вміщається, відкрито конфлікт. */
  function placeAt(tableId: string, seatId: string, key: string): boolean {
    // Дитина в кріслі сідає разом із дорослим — саджаємо дорослого.
    const guestKey = chairHost.get(key) ?? key;
    const outcome = placeGuest(tables, tableId, seatId, guestKey, matesOf(guestKey));
    if (outcome.status === "placed") {
      commit(outcome, guestKey);
      return true;
    }
    setConflict({ tableId, seatId, guestKey, mateKeys: outcome.mates, available: outcome.available });
    return false;
  }

  /** Гостя кинули на стіл — на перше вільне місце. Повний стіл (вибір, кого замінити) — крок 2.15d. */
  function placeAtTable(tableId: string, key: string) {
    const guestKey = chairHost.get(key) ?? key;
    const empty = tables.find((t) => t.id === tableId)?.seats.find((s) => !s.guestKey);
    if (empty) placeAt(tableId, empty.id, guestKey);
  }

  /** «Садимо … без …» — лише сам гість. */
  function placeWithoutMates(c: SeatConflict) {
    commit(placeGuest(tables, c.tableId, c.seatId, c.guestKey, []), c.guestKey);
    setConflict(null);
  }

  /** «Садимо всіх, але пересаджуємо …» — `unit` стає без місця. */
  function placeFreeing(c: SeatConflict, unit: string[]) {
    const outcome = placeFreeingUnit(tables, c, unit);
    commit(outcome, c.guestKey);
    if (outcome.status === "placed") toast.info(`${unit.map(guestName).join(", ")} тепер без місця`);
    setConflict(null);
  }

  return {
    conflict,
    closeConflict: () => setConflict(null),
    matesOf,
    guestName,
    placeAt,
    placeAtTable,
    placeWithoutMates,
    placeFreeing,
  };
}
