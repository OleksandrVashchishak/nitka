// Спільне для «Підтримки» й «Відгуків»: ім'я та email з весілля й акаунта (як у вебі —
// лоадер, поки вантажиться весілля; помилка весілля не заважає формі), надсилання й помилка під кнопкою.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { weddingQueryKey } from "@/hooks/use-couple-names";
import { useAuthStore } from "@/lib/auth-store";
import { submitContactMessage } from "@/lib/contact-api";
import { getMyWedding } from "@/lib/dashboard-api";
import { haptics } from "@/lib/haptics";

import { contactDefaults, sendErrorText } from "./contact-form";

export function useContactForm() {
  const user = useAuthStore((state) => state.user);
  const wedding = useQuery({ queryKey: weddingQueryKey, queryFn: getMyWedding });
  const loading = wedding.isPending;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Підставляємо один раз, коли весілля завантажилось: далі поля — у руках людини.
  const filled = useRef(false);
  useEffect(() => {
    if (loading || filled.current) return;
    filled.current = true;
    const defaults = contactDefaults(wedding.data, user);
    setName(defaults.name);
    setEmail(defaults.email);
  }, [loading, wedding.data, user]);

  function fail(message: string) {
    haptics.error();
    setError(message);
  }

  /** true — надіслано. */
  async function send(message: string) {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await submitContactMessage({ name: name.trim(), email: email.trim(), message: message.trim() });
      haptics.success();
      return true;
    } catch (err) {
      fail(sendErrorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { loading, name, setName, email, setEmail, busy, error, fail, send };
}
