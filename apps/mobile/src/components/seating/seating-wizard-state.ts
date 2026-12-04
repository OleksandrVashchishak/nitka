// Чиста логіка візарда розсадки (seating-wizard.tsx вебу): форма кроку «Столи»,
// призначення гостей у групи, плашка групи. Ланцюжки й діти — спільні з вебом (@/lib/seating-guests).
import type {
  KidsTableShape,
  SeatingFormatId,
  SeatingGuestAssign,
  SeatingGuestGroup,
  SeatingTablesDraft,
} from "@/lib/seating-draft";
import { SEATING_GROUP_COLORS, type SeatingFlatGuest } from "@/lib/seating-guests";

/** Поля кроку «Столи» як у формі вебу: числа — рядками, поки їх редагують. */
export type TablesForm = {
  hasPresidium: boolean;
  presidiumSeats: string;
  format: SeatingFormatId;
  roundTableCount: string;
  roundSeatsPerTable: string;
  longTableCount: string;
  longSeatsPerTable: string;
  hasKidsTable: boolean;
  kidsTableCount: string;
  kidsTableShape: KidsTableShape;
};

export function emptyTablesForm(): TablesForm {
  return {
    hasPresidium: false,
    presidiumSeats: "6",
    format: "round",
    roundTableCount: "",
    roundSeatsPerTable: "",
    longTableCount: "",
    longSeatsPerTable: "",
    hasKidsTable: true,
    kidsTableCount: "",
    kidsTableShape: "round",
  };
}

export function toTablesDraft(form: TablesForm): SeatingTablesDraft {
  return { ...form, presidiumSeats: Math.max(0, Number.parseInt(form.presidiumSeats, 10) || 0) };
}

/** Поле `type="number"` вебу: лишаємо тільки цифри. */
export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** Новим гостям — початкове призначення: дитина за дитячий стіл (якщо він є), решта без групи. */
export function fillDefaultAssignments(
  prev: Record<string, SeatingGuestAssign>,
  rows: SeatingFlatGuest[],
  hasKidsTable: boolean,
): Record<string, SeatingGuestAssign> {
  let next: Record<string, SeatingGuestAssign> | null = null;
  for (const row of rows) {
    if (prev[row.key] !== undefined) continue;
    next ??= { ...prev };
    next[row.key] = row.toKidsTable && hasKidsTable ? "kids" : null;
  }
  return next ?? prev;
}

/** Видалена група знімає призначення з усіх її гостей. */
export function clearGroupAssignments(
  prev: Record<string, SeatingGuestAssign>,
  groupId: string,
): Record<string, SeatingGuestAssign> {
  const next = { ...prev };
  for (const key of Object.keys(next)) {
    if (next[key] === groupId) next[key] = null;
  }
  return next;
}

export type AssignBadge =
  | { kind: "empty"; label: string }
  | { kind: "presidium"; label: string }
  | { kind: "kids"; label: string }
  | { kind: "group"; label: string; color: string };

const EMPTY_LABEL = "Обрати групу";

/** Плашка призначення (AssignControl): колір групи — за її порядком серед названих груп. */
export function assignBadge(value: SeatingGuestAssign, namedGroups: SeatingGuestGroup[]): AssignBadge {
  if (value === "presidium") return { kind: "presidium", label: "Президіум" };
  if (value === "kids") return { kind: "kids", label: "Дитячий стіл" };
  if (typeof value === "string") {
    const index = namedGroups.findIndex((group) => group.id === value);
    if (index >= 0) {
      return {
        kind: "group",
        label: namedGroups[index].name,
        color: SEATING_GROUP_COLORS[index % SEATING_GROUP_COLORS.length],
      };
    }
  }
  return { kind: "empty", label: EMPTY_LABEL };
}

export type AssignOption = { value: SeatingGuestAssign; label: string };

/** Пункти вибору групи — ті самі, що в <select> вебу. */
export function assignOptions(
  namedGroups: SeatingGuestGroup[],
  hasPresidium: boolean,
  hasKidsTable: boolean,
): AssignOption[] {
  return [
    { value: null, label: EMPTY_LABEL },
    ...namedGroups.map((group) => ({ value: group.id, label: group.name })),
    ...(hasPresidium ? [{ value: "presidium", label: "Президіум" }] : []),
    ...(hasKidsTable ? [{ value: "kids", label: "Дитячий стіл" }] : []),
  ];
}

/**
 * Плашку приєднаного гостя (не першого в ланцюжку) показуємо, лише якщо в нього
 * є призначення або голова ланцюжка сидить за дитячим столом.
 */
export function showAssign(
  row: SeatingFlatGuest,
  linked: boolean,
  assignments: Record<string, SeatingGuestAssign>,
): boolean {
  if (!linked) return true;
  if ((assignments[row.key] ?? null) !== null) return true;
  return row.linkedTo ? assignments[row.linkedTo] === "kids" : false;
}

/** «24 гостей / 1 гість / 3 гості» (guestsPhrase у couple-seating-page.tsx). */
export function guestsPhrase(n: number) {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return `${n} гостей`;
  if (last === 1) return `${n} гість`;
  if (last >= 2 && last <= 4) return `${n} гості`;
  return `${n} гостей`;
}

export function groupId() {
  return `grp-${Math.random().toString(36).slice(2, 9)}`;
}
