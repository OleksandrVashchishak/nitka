"use client";

import Image from "next/image";
import { CUSTOM_DESIGN } from "@/components/website/editor/design-catalog";
import { SiteCover } from "@/components/website/site-cover";
import {
  IconExternalLink,
  IconPencil,
} from "@/components/website/website-icons";
import type { WebsiteContent } from "@/lib/website-api";

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${d.getFullYear()}`;
}

export type WebsiteSummaryVariant = "draft" | "unpublished" | "published";

type Props = {
  variant: WebsiteSummaryVariant;
  templateId: string;
  content: WebsiteContent;
  weddingDate?: string | null;
  names: string;
  description: string;
  displayUrl: string;
  publicHref: string;
  lastEditedLabel?: string;
  busy: boolean;
  onShare: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onEdit: () => void;
};

export function WebsiteSummary({
  variant,
  templateId,
  content,
  weddingDate,
  names,
  description,
  displayUrl,
  publicHref,
  lastEditedLabel,
  busy,
  onShare,
  onPublish,
  onUnpublish,
  onEdit,
}: Props) {
  const published = variant === "published";
  const draft = variant === "draft";
  // Обрали кастомний — не показуємо тему, якої пара не обирала; заявку — окремим блоком у картці.
  const custom = content.customDesign;
  const requestedAt = custom?.chosen ? custom.requestedAt : "";

  return (
    <aside className="ws-summary">
      {custom?.chosen ? (
        <div
          className="ws-summary__cover ws-summary__cover--custom"
          aria-hidden
        >
          <Image
            src={CUSTOM_DESIGN.thumb}
            alt=""
            fill
            sizes="(max-width: 1100px) 361px, 60vw"
            className="ws-summary__cover-img"
          />
        </div>
      ) : (
        <SiteCover
          className="ws-summary__cover"
          siteClassName="ws-summary__site"
          templateId={templateId}
          content={content}
          weddingDate={weddingDate}
          siteWidth={1440}
        />
      )}

      <div className="ws-summary__card">
        {requestedAt ? (
          <div className="ws-summary__request">
            <span className="ws-summary__eyebrow">Індивідуальний дизайн</span>
            <p className="ws-summary__request-title">
              Заявку надіслано {formatDate(requestedAt)}
            </p>
            <p className="ws-summary__meta">
              Ми передзвонимо, щоб обговорити ваші ідеї та деталі. А поки можете
              наповнювати сайт текстами й фото.
            </p>
            <hr className="ws-summary__divider" />
          </div>
        ) : null}
        <div className="ws-summary__head">
          <h2 className="ws-summary__names">{names}</h2>
          {published ? (
            <span className="ws-badge">Опубліковано</span>
          ) : (
            <span className="ws-badge ws-badge--unpublished">
              Не опубліковано
            </span>
          )}
        </div>

        {draft ? (
          lastEditedLabel ? (
            <p className="ws-summary__meta">
              Останнє редагування: {lastEditedLabel}
            </p>
          ) : null
        ) : (
          <p className="ws-summary__desc">{description}</p>
        )}
        <hr
          className={`ws-summary__divider${draft ? " ws-summary__desktop" : ""}`}
        />
        {draft ? null : <p className="ws-summary__url">{displayUrl}</p>}

        {draft ? (
          <button
            type="button"
            className="ws-btn ws-btn--solid ws-btn--block ws-summary__desktop"
            onClick={onEdit}
          >
            Продовжити створювати сайт
          </button>
        ) : null}

        {variant === "unpublished" ? (
          <div className="ws-summary__actions ws-summary__desktop">
            <button
              type="button"
              className="ws-btn ws-btn--solid"
              disabled={busy}
              onClick={onPublish}
            >
              Опублікувати
            </button>
            <button type="button" className="ws-summary__link" onClick={onEdit}>
              <span className="ws-summary__link-icon">
                <IconPencil />
              </span>
              Редагувати сайт
            </button>
          </div>
        ) : null}

        {published ? (
          <div className="ws-summary__buttons">
            <a
              href={publicHref}
              target="_blank"
              rel="noreferrer"
              className="ws-btn ws-btn--solid ws-summary__desktop"
            >
              <span className="ws-btn__icon">
                <IconExternalLink />
              </span>
              Перейти на сайт
            </a>
            <button
              type="button"
              className="ws-btn ws-btn--burgundy"
              onClick={onShare}
            >
              Надіслати запрошення
            </button>
            <button
              type="button"
              className="ws-summary__cancel"
              disabled={busy}
              onClick={onUnpublish}
            >
              Скасувати публікацію
            </button>
          </div>
        ) : null}
      </div>

      {published ? (
        <div className="ws-summary__footer ws-summary__desktop">
          <button type="button" className="ws-summary__link" onClick={onEdit}>
            <span className="ws-summary__link-icon">
              <IconPencil />
            </span>
            Редагувати сайт
          </button>
          <button
            type="button"
            className="ws-summary__link ws-summary__link--muted"
            disabled={busy}
            onClick={onUnpublish}
          >
            Скасувати публікацію
          </button>
        </div>
      ) : null}

      <div className="ws-summary__bar">
        {draft ? (
          <button
            type="button"
            className="ws-btn ws-btn--bar ws-btn--bar-solid"
            onClick={onEdit}
          >
            Продовжити створювати сайт
          </button>
        ) : (
          <>
            <button
              type="button"
              className="ws-btn ws-btn--bar ws-btn--bar-outline"
              onClick={onEdit}
            >
              Редагувати сайт
            </button>
            {published ? (
              <a
                href={publicHref}
                target="_blank"
                rel="noreferrer"
                className="ws-btn ws-btn--bar ws-btn--bar-solid"
              >
                Перейти на сайт
              </a>
            ) : (
              <button
                type="button"
                className="ws-btn ws-btn--bar ws-btn--bar-solid"
                disabled={busy}
                onClick={onPublish}
              >
                Опублікувати
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
