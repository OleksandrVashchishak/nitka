"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { submitContactMessage } from "@/lib/contact-api";
import "@/styles/landing/contact.scss";

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Пошта, з якої щойно надіслали; null — показуємо форму. */
  const [sentFrom, setSentFrom] = useState<string | null>(null);
  const sentRef = useRef<HTMLDivElement>(null);

  // Форма зникає разом із фокусом на кнопці, тож переводимо його на підтвердження.
  useEffect(() => {
    if (!sentFrom) return;
    sentRef.current?.focus({ preventScroll: true });
    sentRef.current?.scrollIntoView({ block: "nearest" });
  }, [sentFrom]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      setName("");
      setEmail("");
      setMessage("");
      setSentFrom(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не вдалося надіслати");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fata-contact">
      <div className="fata-contact-main">
        <div className="fata-contact-copy">
          <p className="fata-contact-eyebrow">
            FATA.STUDIO • НАПИШІТЬ НАМ
          </p>
          <h1 className="fata-contact-title">
            Маєте питання або пропозиції? Напишіть нам
          </h1>
          <p className="fata-contact-lead">
            Фідбек, партнерські пропозиції, побажання, ідеї — все сюди.
          </p>
        </div>

        {sentFrom ? (
          <div
            ref={sentRef}
            className="fata-contact-sent"
            role="status"
            tabIndex={-1}
          >
            <svg viewBox="0 0 56 56" fill="none" aria-hidden>
              <circle cx="28" cy="28" r="28" fill="#ff4200" />
              <path
                d="M18 28.5l7 7 13-14"
                stroke="#fff"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h2>Ваше повідомлення відправлено</h2>
            <p>
              Дякуємо! Якщо потрібна відповідь, напишемо на{" "}
              <strong>{sentFrom}</strong>.
            </p>
            <button type="button" onClick={() => setSentFrom(null)}>
              Написати ще
            </button>
          </div>
        ) : (
          <form className="fata-contact-form" onSubmit={onSubmit} noValidate>
            <div className="fata-contact-row">
              <label className="fata-contact-field">
                <input
                  type="text"
                  name="name"
                  aria-label="Ім'я"
                  autoComplete="name"
                  placeholder="Ім'я"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={120}
                  disabled={busy}
                />
              </label>
              <label className="fata-contact-field">
                <input
                  type="email"
                  name="email"
                  aria-label="Емайл"
                  autoComplete="email"
                  placeholder="Емайл"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={254}
                  disabled={busy}
                />
              </label>
            </div>

            <label className="fata-contact-field fata-contact-field--message">
              <textarea
                name="message"
                aria-label="Повідомлення"
                placeholder="Ваше запитання, пропозиція, побажання ітд"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                maxLength={5000}
                rows={2}
                disabled={busy}
              />
            </label>

            <button
              type="submit"
              className="fata-contact-submit"
              disabled={busy}
            >
              {busy ? "Надсилаємо…" : "Надіслати"}
            </button>

            {error ? (
              <p className="fata-contact-status is-err" role="alert">
                {error}
              </p>
            ) : null}
          </form>
        )}
      </div>
    </div>
  );
}
