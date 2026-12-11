"use client";

import { useSavedFlash } from "@/hooks/use-saved-flash";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { CabinetPageHeader } from "@/components/cabinet-page-header";
import { InvitationCard } from "@/components/invitation-card";
import { RequireAuth } from "@/components/require-auth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { PageLoader } from "@/components/ui-loader";
import { uploadFile } from "@/lib/client-api";
import { INVITATION_THEMES } from "@/lib/invitation-themes";
import {
  getMyInvitation,
  normalizeInvitationContent,
  upsertMyInvitation,
  type InvitationContent,
  type InvitationMineResponse,
} from "@/lib/invitations-api";
import { getErrorMessage, toast } from "@/lib/toast";
import "@/styles/cabinet/cabinet.scss";

const fieldClass =
  "w-full border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-sage";

/* eslint-disable @next/next/no-img-element */
function CoverField({
  value,
  onChange,
}: {
  value: string;
  onChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function onFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadFile(file);
      onChange(res.url);
    } catch (err) {
      toast.error("Не вдалось завантажити", getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <span className="mb-1 block text-sm text-ink-soft">Обкладинка</span>
      {value ? (
        <div className="relative mb-3 aspect-[5/4] max-w-xs overflow-hidden border border-line">
          <img src={value} alt="" className="h-full w-full object-cover" />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="cursor-pointer border border-line bg-white px-3 py-2 text-sm text-ink transition hover:border-sage/40 hover:bg-mist disabled:opacity-50"
        >
          {uploading ? "Завантажуємо…" : value ? "Змінити фото" : "Додати фото"}
        </button>
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            className="cursor-pointer border border-line px-3 py-2 text-sm text-ink-soft hover:bg-mist"
          >
            Прибрати
          </button>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
    </div>
  );
}

function InvitationsEditorInner() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, flashSaved] = useSavedFlash();
  const [data, setData] = useState<InvitationMineResponse | null>(null);
  const [templateId, setTemplateId] = useState("sage-linen");
  const [content, setContent] = useState<InvitationContent>(
    normalizeInvitationContent(null),
  );
  const [printGuestName, setPrintGuestName] = useState("");

  function printInvitation() {
    document.body.classList.add("printing-invitation");
    const cleanup = () => {
      document.body.classList.remove("printing-invitation");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    // fallback if afterprint never fires (some browsers)
    window.setTimeout(cleanup, 60_000);
    window.print();
  }

  useEffect(() => {
    void (async () => {
      try {
        const res = await getMyInvitation();
        setData(res);
        setTemplateId(res.invitation.templateId);
        setContent(
          normalizeInvitationContent(res.invitation.content, {
            headline: res.wedding.coupleName,
            dateLabel: new Intl.DateTimeFormat("uk-UA", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date(res.wedding.date)),
            address: res.wedding.city,
          }),
        );
      } catch (err) {
        toast.error("Не вдалось завантажити", getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  function patch<K extends keyof InvitationContent>(
    key: K,
    value: InvitationContent[K],
  ) {
    setContent((prev) => ({ ...prev, [key]: value }));
  }

  async function onSave(e?: FormEvent) {
    e?.preventDefault();
    setSaving(true);
    try {
      const res = await upsertMyInvitation({ templateId, content });
      setContent(normalizeInvitationContent(res.invitation.content));
      setTemplateId(res.invitation.templateId);
      // Успіх показує сама кнопка (галочка) — тост у правому куті її б перекрив.
      flashSaved();
    } catch (err) {
      toast.error("Помилка", getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading || !data) {
    return <PageLoader label="Завантажуємо запрошення…" />;
  }

  return (
    <div className="cabinet-tasks-page">
      <div className="no-print">
        <CabinetPageHeader
          title="Запрошення"
          actions={
            <>
              <Button href="/guests" tone="outline" size="s">
                До гостей
              </Button>
              <Button
                type="button"
                tone="outline"
                size="s"
                onClick={printInvitation}
              >
                Друк / PDF
              </Button>
              <Button
                type="button"
                tone="black"
                size="s"
                loading={saving}
                saved={saved}
                onClick={() => void onSave()}
              >
                Зберегти
              </Button>
            </>
          }
        />
        <p className="mt-2 max-w-xl text-[15px] leading-6 text-[#5c574e]">
          Обери стиль і текст листівки. Роздача й статус гостей — у розділі
          Гості.
        </p>
      </div>

      <div className="invitations-editor-layout mt-8 grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <form
          onSubmit={(e) => void onSave(e)}
          className="no-print order-2 min-w-0 space-y-6 lg:order-1"
        >
          <section className="cabinet-panel">
            <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              Темплейт
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {INVITATION_THEMES.map((theme) => {
                const selected = templateId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setTemplateId(theme.id)}
                    className={`cursor-pointer border p-3 text-left transition ${
                      selected
                        ? "border-sage bg-sage/10"
                        : "border-line hover:border-sage/40"
                    }`}
                  >
                    <div
                      className="mb-3 h-14 border"
                      style={{
                        background: theme.colors.bg,
                        borderColor: theme.colors.line,
                      }}
                    />
                    <p className="font-[family-name:var(--font-unbounded)] text-base text-ink">
                      {theme.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-soft">
                      {theme.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-4 border border-line bg-white p-4 sm:p-5">
            <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              Текст
            </p>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Імена</span>
              <input
                value={content.headline}
                onChange={(e) => patch("headline", e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Відкриття</span>
              <input
                value={content.opener}
                onChange={(e) => patch("opener", e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Текст</span>
              <Textarea
                plain
                rows={3}
                value={content.body}
                onChange={(e) => patch("body", e.target.value)}
                inputClassName={fieldClass}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm text-ink-soft">Дата</span>
                <input
                  value={content.dateLabel}
                  onChange={(e) => patch("dateLabel", e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-ink-soft">Час</span>
                <input
                  value={content.timeLabel}
                  onChange={(e) => patch("timeLabel", e.target.value)}
                  className={fieldClass}
                />
              </label>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Місце</span>
              <input
                value={content.venue}
                onChange={(e) => patch("venue", e.target.value)}
                placeholder="Назва локації"
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Адреса</span>
              <input
                value={content.address}
                onChange={(e) => patch("address", e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">Дрес-код</span>
              <input
                value={content.dressCode}
                onChange={(e) => patch("dressCode", e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-ink-soft">
                Нотатка про підтвердження
              </span>
              <Textarea
                plain
                rows={2}
                value={content.rsvpNote}
                onChange={(e) => patch("rsvpNote", e.target.value)}
                inputClassName={fieldClass}
              />
            </label>
            <CoverField
              value={content.coverImageUrl}
              onChange={(url) => patch("coverImageUrl", url)}
            />
            <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
              <Checkbox
                checked={content.showWebsiteLink}
                onCheckedChange={(v) => patch("showWebsiteLink", v)}
                aria-label="Показувати лінк на весільний сайт"
                className="mt-0.5"
              />
              <span className="min-w-0 leading-snug">
                Показувати лінк на весільний сайт
                {!data.website ? (
                  <span className="text-ink-soft">
                    {" "}
                    (спочатку опублікуй{" "}
                    <Link href="/website" className="underline">
                      сайт
                    </Link>
                    )
                  </span>
                ) : null}
              </span>
            </label>
          </section>
        </form>

        <div className="order-1 min-w-0 lg:order-2 lg:sticky lg:top-24 lg:self-start">
          <div className="no-print mb-3 flex flex-wrap items-end justify-between gap-3">
            <p className="text-xs uppercase tracking-[0.14em] text-ink-soft">
              Превʼю листівки
            </p>
            <button
              type="button"
              onClick={printInvitation}
              className="cursor-pointer text-xs font-medium uppercase tracking-[0.12em] text-sage-deep hover:underline"
            >
              Друк / PDF
            </button>
          </div>
          <label className="no-print mb-3 block">
            <span className="text-[10px] uppercase tracking-[0.14em] text-ink-soft">
              Імʼя на друк (опційно)
            </span>
            <input
              value={printGuestName}
              onChange={(e) => setPrintGuestName(e.target.value)}
              placeholder="Напр. Олено"
              className="mt-1.5 w-full border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sage"
            />
          </label>
          <div
            className="print-invitation-sheet overflow-hidden border border-line shadow-sm"
            style={{
              background: INVITATION_THEMES.find((t) => t.id === templateId)
                ?.colors.bg,
            }}
          >
            <InvitationCard
              templateId={templateId}
              content={content}
              guestName={printGuestName.trim() || undefined}
              websiteUrl={data.website?.url ?? null}
              hideWebsiteLinkOnPrint
            />
          </div>
          <p className="no-print mt-2 text-xs text-ink-soft">
            У діалозі друку обери принтер або «Зберегти як PDF». Формат — A5.
          </p>
        </div>
      </div>
    </div>
  );
}

export function InvitationsEditorPage() {
  return (
    <RequireAuth roles={["COUPLE"]}>
      <InvitationsEditorInner />
    </RequireAuth>
  );
}
