import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { DELETE_ACCOUNT_DOC } from "@/lib/legal-content";

// Публічна сторінка для Google Play (Data safety → URL видалення акаунта). Логіка — apps/api/src/auth/account-deletion.ts.
export const metadata: Metadata = {
  title: DELETE_ACCOUNT_DOC.title,
  description: DELETE_ACCOUNT_DOC.description,
  alternates: { canonical: "/delete-account" },
};

export default function DeleteAccountRoute() {
  return <LegalPage doc={DELETE_ACCOUNT_DOC} />;
}
