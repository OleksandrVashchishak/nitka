// Чернетка розсадки (візард, модалка груп, план). Типи живуть у lib, а не в
// seating-wizard.tsx, щоб seating-api.ts і мобілка не тягнули компонент.

export type SeatingFormatId = "round" | "long" | "mixed" | "p-shape" | "t-shape";

export type KidsTableShape = "round" | "long";

export type SeatingTablesDraft = {
  hasPresidium: boolean;
  presidiumSeats: number;
  format: SeatingFormatId;
  roundTableCount: string;
  roundSeatsPerTable: string;
  longTableCount: string;
  longSeatsPerTable: string;
  hasKidsTable: boolean;
  kidsTableCount: string;
  kidsTableShape: KidsTableShape;
};

export type SeatingGuestGroup = {
  id: string;
  name: string;
};

export type SeatingGuestAssign = string | "presidium" | "kids" | null;

export type SeatingGuestsDraft = {
  groups: SeatingGuestGroup[];
  assignments: Record<string, SeatingGuestAssign>;
  /** Locally unlinked companion keys (wizard / plan). */
  detachedKeys: string[];
};

const LEGACY_FORMAT_MAP: Record<string, SeatingFormatId> = {
  "presidium-round": "round",
  "presidium-long": "long",
  "presidium-mixed": "mixed",
};

export function normalizeSeatingFormat(id: unknown): SeatingFormatId {
  if (typeof id !== "string") return "round";
  if (id in LEGACY_FORMAT_MAP) return LEGACY_FORMAT_MAP[id]!;
  if (
    id === "round" ||
    id === "long" ||
    id === "mixed" ||
    id === "p-shape" ||
    id === "t-shape"
  ) {
    return id;
  }
  return "round";
}

export function formatNeedsRound(format: SeatingFormatId) {
  return format === "round" || format === "mixed";
}

export function formatNeedsLong(format: SeatingFormatId) {
  return format === "long" || format === "mixed";
}
