import { apiFetch } from "@/lib/client-api";
import type { InspirationBoard } from "@/lib/inspiration-boards";

/** `boards: null` — пара ще нічого не зберігала. */
export type InspirationState = { boards: InspirationBoard[] | null };

export function getInspirationBoards() {
  return apiFetch<InspirationState>("/api/weddings/me/inspiration");
}

export function putInspirationBoards(boards: InspirationBoard[]) {
  return apiFetch<InspirationState>("/api/weddings/me/inspiration", {
    method: "PUT",
    body: JSON.stringify({ boards }),
  });
}
