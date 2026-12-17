"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/text-input";
import { useSavedFlash } from "@/hooks/use-saved-flash";

type Props = {
  busy?: boolean;
  /** false — акаунт з Google без пароля: поле «Поточний пароль» не потрібне. */
  hasPassword?: boolean;
  onSubmit: (input: {
    currentPassword?: string;
    newPassword: string;
  }) => Promise<void> | void;
};

export function SettingsPasswordCard({
  busy = false,
  hasPassword = true,
  onSubmit,
}: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, flashSaved] = useSavedFlash();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("Новий пароль має бути щонайменше 8 символів");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Паролі не збігаються");
      return;
    }
    await onSubmit(
      hasPassword ? { currentPassword, newPassword } : { newPassword },
    );
    flashSaved();
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <section
      className="cabinet-settings-card"
      aria-labelledby="settings-password-title"
    >
      <h3 id="settings-password-title" className="cabinet-settings-card-title">
        {hasPassword ? "Зміна пароля" : "Пароль"}
      </h3>
      {hasPassword ? null : (
        <p className="cabinet-settings-head-text">
          Ви входите через Google. Задайте пароль, щоб входити ще й за поштою.
        </p>
      )}
      <form
        className="cabinet-settings-fields"
        onSubmit={(e) => void handleSubmit(e)}
      >
        {hasPassword ? (
          <TextInput
            label="Поточний пароль"
            size="m"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        ) : null}
        <TextInput
          label="Новий пароль"
          size="m"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          placeholder="Введіть новий пароль"
          required
        />
        <TextInput
          label="Підтвердження пароля"
          size="m"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          placeholder="Повторіть пароль"
          required
        />
        {error ? (
          <p className="cabinet-settings-stub" role="alert">
            {error}
          </p>
        ) : null}
        <div className="cabinet-settings-card-actions">
          <Button
            type="submit"
            tone="ghost"
            size="m"
            loading={busy}
            saved={saved}
            savedLabel={hasPassword ? "Пароль змінено" : "Пароль встановлено"}
          >
            {hasPassword ? "Змінити пароль" : "Встановити пароль"}
          </Button>
        </div>
      </form>
    </section>
  );
}
