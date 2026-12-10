// Посадка гостя на місце (seatFromPicker / commitPlacement вебу): ланцюжок сідає поруч,
// обмін і витіснення — з тостом; не вміщається ланцюжок — конфлікт («Що робимо?»).
// Правила — у спільних @/lib/seating-place і @/lib/seating-plan.
import { useCallback, useState } from "react";

import { placeGuest, type PlaceOutcome } from "@/lib/seating-place";
import {
  chainMates,
  placeFreeingUnit,
  replaceAtTable,
  type PlanFlatGuest,
  type PlanTable,
  type SeatAt,
  type SeatConflict,
} from "@/lib/seating-plan";
import { toast } from "@/lib/toast";

import { undoToast } from "./undo-toast";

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
  /** Гостя кинули на повний стіл — «За столом N більше немає місця». */
  const [fullTable, setFullTable] = useState<{ tableId: string; guestKey: string } | null>(null);

  const matesOf = useCallback(
    (key: string) => chainMates(key, { flat, guestMap, tables, seatOf, detachedKeys, chairHost }),
    [flat, guestMap, tables, seatOf, detachedKeys, chairHost],
  );
  const guestName = (key: string) => guestMap.get(key)?.name ?? "Гість";

  /**
   * Посадка відбулась. `undo` — посадка пальцем (перетягування, «Пересадити»): тост із «Скасувати»,
   * що повертає план, яким він був до неї.
   */
  function commit(outcome: PlaceOutcome<PlanTable>, guestKey: string, undo = false) {
    if (outcome.status !== "placed") return;
    const before = tables;
    setTables(() => outcome.tables);
    let message: string | null = null;
    if (outcome.swappedWith) {
      message = `${guestName(guestKey)} і ${guestName(outcome.swappedWith)} помінялися місцями`;
    } else if (outcome.evicted) {
      message = `${guestName(outcome.evicted)} тепер без місця`;
    } else if (undo) {
      const table = outcome.tables.find((t) => t.seats.some((s) => s.guestKey === guestKey));
      message = table ? `${guestName(guestKey)} — ${table.label}` : null;
    }
    if (message && undo) undoToast(message, () => setTables(() => before));
    else if (message) toast.info(message);
    if (outcome.leftOut.length) toast.info(`Без місця: ${outcome.leftOut.map(guestName).join(", ")}`);
  }

  /** Посадити гостя (з ланцюжком) на місце. false — ланцюжок не вміщається, відкрито конфлікт. */
  function placeAt(tableId: string, seatId: string, key: string, undo = false): boolean {
    // Дитина в кріслі сідає разом із дорослим — саджаємо дорослого.
    const guestKey = chairHost.get(key) ?? key;
    const outcome = placeGuest(tables, tableId, seatId, guestKey, matesOf(guestKey));
    if (outcome.status === "placed") {
      commit(outcome, guestKey, undo);
      return true;
    }
    setConflict({ tableId, seatId, guestKey, mateKeys: outcome.mates, available: outcome.available });
    return false;
  }

  /** Гостя кинули на стіл — на перше вільне місце; стіл повний — питаємо, кого замінити. */
  function placeAtTable(tableId: string, key: string, undo = false) {
    const guestKey = chairHost.get(key) ?? key;
    const table = tables.find((t) => t.id === tableId);
    const empty = table?.seats.find((s) => !s.guestKey);
    if (empty) placeAt(tableId, empty.id, guestKey, undo);
    else if (table && !table.seats.some((s) => s.guestKey === guestKey)) setFullTable({ tableId, guestKey });
  }

  /** Повний стіл: `occupantKey` стає без місця, гість сідає на його місце. */
  function replaceAtFullTable(occupantKey: string) {
    const target = fullTable;
    setFullTable(null);
    if (!target) return;
    const outcome = replaceAtTable(tables, target.tableId, occupantKey, target.guestKey);
    if (!outcome) return;
    commit(outcome, target.guestKey);
    toast.info(`${guestName(occupantKey)} тепер без місця`);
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
    fullTable,
    closeFullTable: () => setFullTable(null),
    replaceAtFullTable,
    placeWithoutMates,
    placeFreeing,
  };
}
