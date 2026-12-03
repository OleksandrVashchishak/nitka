// BudgetPayerAvatar з budget-page.tsx.
import { ResponsibleAvatar, ResponsibleAvatarDuo } from "@/components/cabinet/responsible-avatar";

import type { Payer } from "./budget";

export function PayerAvatar({ payer, ownerName, partnerName }: { payer: Payer; ownerName: string; partnerName: string }) {
  if (payer === "couple") return <ResponsibleAvatarDuo ownerName={ownerName} partnerName={partnerName} />;
  if (payer === "owner" || payer === "parents_owner") return <ResponsibleAvatar name={ownerName} tone={payer} />;
  if (payer === "partner" || payer === "parents_partner") return <ResponsibleAvatar name={partnerName} tone={payer} />;
  if (payer === "unknown") return <ResponsibleAvatar tone="none" letter="—" />;
  return <ResponsibleAvatar tone="other" letter="?" />;
}
