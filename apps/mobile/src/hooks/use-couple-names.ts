// Імена пари для аватарок сторін і підписів фільтрів — як у guests-page.tsx вебу
// (getMyWedding → partnerOneName / partnerTwoName, перше слово, запасні «Наречена» / «Наречений»).
import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/lib/auth-store";
import { getMyWedding } from "@/lib/dashboard-api";

export const weddingQueryKey = ["wedding", "me"] as const;

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "";
}

export function useCoupleNames() {
  const userName = useAuthStore((state) => state.user?.name ?? "");
  const { data: wedding } = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
  const oneRaw = wedding?.partnerOneName?.trim() || userName.trim();
  const twoRaw = wedding?.partnerTwoName?.trim() || "";
  return {
    ownerName: firstName(oneRaw) || "Наречена",
    partnerName: firstName(twoRaw) || "Наречений",
  };
}
