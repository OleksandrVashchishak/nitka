// «Підтримка» — крок 2.9. Еталон: support-page.tsx на мобілці (≤767px): назад + заголовок,
// картка з «Ім'я», «Email», «Ваше запитання» і кнопкою на всю ширину, помилка під нею.
import { useState } from "react";

import { ContactFields, ContactShell } from "@/components/contact/contact-ui";
import { LIMITS } from "@/components/contact/contact-form";
import { useContactForm } from "@/components/contact/use-contact-form";
import { toast } from "@/lib/toast";
import { Button } from "@/ui/button";
import { Textarea } from "@/ui/textarea";

/** .cabinet-support-message */
const MESSAGE_MIN_HEIGHT = 128;

export function SupportScreen() {
  const form = useContactForm();
  const [message, setMessage] = useState("");

  async function onSubmit() {
    if (await form.send(message)) {
      setMessage("");
      toast.success("Надіслано", "Ми відповімо якнайшвидше");
    }
  }

  return (
    <ContactShell title="Підтримка" testID="screen-support" loading={form.loading} error={form.error}>
      <ContactFields
        name={form.name}
        email={form.email}
        onName={form.setName}
        onEmail={form.setEmail}
        busy={form.busy}
        testIDPrefix="support"
      />
      <Textarea
        label="Ваше запитання"
        placeholder="Напишіть запитання"
        value={message}
        onChangeText={setMessage}
        maxLength={LIMITS.message}
        minHeight={MESSAGE_MIN_HEIGHT}
        editable={!form.busy}
        testID="support-message"
      />
      <Button
        tone="ink"
        size="l"
        fullWidth
        loading={form.busy}
        loadingText="Надсилаємо…"
        testID="support-submit"
        onPress={() => void onSubmit()}
      >
        Надіслати
      </Button>
    </ContactShell>
  );
}
