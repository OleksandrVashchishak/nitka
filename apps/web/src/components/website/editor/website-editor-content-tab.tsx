"use client";

import { useRef, useState, type ReactNode } from "react";
import { WebsiteToggle } from "@/components/website/editor/website-editor-toggle";
import { DateInput } from "@/components/ui/date-input";
import { DeleteConfirmModal } from "@/components/delete-confirm-modal";
import { IconTrash } from "@/components/icon-trash";
import { WebsiteImageField } from "@/components/website/editor/website-image-field";
import { Select } from "@/components/ui/select";
import { TextInput } from "@/components/ui/text-input";
import { Textarea } from "@/components/ui/textarea";
import { OTHER_TITLE } from "@/lib/normalize-website-content";
import type {
  WebsiteContent,
  WebsiteScheduleItem,
  WebsiteSections,
} from "@/lib/website-api";
// Вікно «Видалити подію?» (DeleteConfirmModal) стилізоване в кабінетних стилях.
import "@/styles/cabinet/cabinet.scss";

type BlockId = "hero" | "timer" | "schedule" | "about" | "details" | "rsvp";

/** Тексти «Про нас», які вмикаються самим текстом: порожній рядок — пункт вимкнений. */
type TextKey = "subheadline" | "groomBio" | "proposalBody";

type Props = {
  content: WebsiteContent;
  brideName: string;
  groomName: string;
  onChange: (next: WebsiteContent) => void;
  onNamesChange: (bride: string, groom: string) => void;
  mobilePreview?: boolean;
};

// «Підтвердіть присутність» — окремий блок, не входить у «Деталі весілля».
const DETAIL_KEYS = ["registry", "dressCode", "travel", "gallery", "qa"] as const;

const TIME_OPTIONS = Array.from({ length: 96 }, (_, i) =>
  `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`,
);

function dateLabelToIso(label?: string) {
  const m = label?.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
  if (!m) return "";
  const year = m[3].length === 2 ? `20${m[3]}` : m[3];
  return `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

function isEmptyEvent(item: WebsiteScheduleItem) {
  return !item.time.trim() && !item.title.trim() && !item.detail.trim();
}

export function WebsiteEditorContentTab({
  content,
  brideName,
  groomName,
  onChange,
  onNamesChange,
  mobilePreview = false,
}: Props) {
  const [openId, setOpenId] = useState<BlockId | null>("hero");
  const [eventToDelete, setEventToDelete] = useState<number | null>(null);
  // Вимкнений пункт ховаємо з сайту, але текст і підпункти пам'ятаємо — увімкнули назад, і все на місці.
  const hiddenTexts = useRef<Partial<Record<TextKey, string>>>({});
  const hiddenDetails = useRef<Partial<WebsiteSections> | null>(null);

  const sections = content.sections;
  const detailsOn = DETAIL_KEYS.some((key) => sections[key]);

  function patch(partial: Partial<WebsiteContent>) {
    onChange({ ...content, ...partial });
  }

  function patchSections(partial: Partial<WebsiteSections>) {
    patch({ sections: { ...sections, ...partial } });
  }

  function toggleOpen(id: BlockId) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  /** Увімкнули блок — розгортаємо його, вимкнули — згортаємо. */
  function openOnToggle(id: BlockId, on: boolean) {
    setOpenId((prev) => (on ? id : prev === id ? null : prev));
  }

  function updateEvent(index: number, partial: Partial<WebsiteScheduleItem>) {
    const scheduleItems = content.scheduleItems.map((item, i) =>
      i === index ? { ...item, ...partial } : item,
    );
    patch({ scheduleItems });
  }

  function removeEvent(index: number) {
    patch({
      scheduleItems: content.scheduleItems.filter((_, i) => i !== index),
    });
  }

  function askRemoveEvent(index: number) {
    const item = content.scheduleItems[index];
    if (!item || isEmptyEvent(item)) {
      removeEvent(index);
      return;
    }
    setEventToDelete(index);
  }

  function addEvent() {
    patch({
      scheduleItems: [
        ...content.scheduleItems,
        { time: "", title: "", detail: "" },
      ],
    });
  }

  function setGalleryImage(index: number, url: string) {
    const next = [...content.galleryImages];
    while (next.length <= index) next.push("");
    next[index] = url;
    while (next.length && !next[next.length - 1]) next.pop();
    patch({ galleryImages: next });
  }

  function toggleText(key: TextKey, on: boolean) {
    if (!on) {
      hiddenTexts.current[key] = content[key];
      patch({ [key]: "" });
      return;
    }
    const remembered = hiddenTexts.current[key] ?? "";
    patch({ [key]: remembered.trim() ? remembered : " " });
  }

  function toggleDetails(on: boolean) {
    if (!on) {
      hiddenDetails.current = Object.fromEntries(
        DETAIL_KEYS.map((key) => [key, sections[key]]),
      );
      patchSections(Object.fromEntries(DETAIL_KEYS.map((key) => [key, false])));
      return;
    }
    patchSections(hiddenDetails.current ?? { dressCode: true, registry: true });
  }

  function textItem(
    key: TextKey,
    label: string,
    placeholder: string,
    photos: ReactNode,
  ) {
    return (
      <NestedItem
        label={label}
        checked={content[key].length > 0}
        onCheckedChange={(v) => toggleText(key, v)}
      >
        <Textarea
          plain
          inputClassName="we-blocks__textarea"
          value={content[key] === " " ? "" : content[key]}
          // Порожній текст вимикає пункт, тож стертий до кінця лишаємо пробілом.
          onChange={(e) => patch({ [key]: e.target.value || " " })}
          placeholder={placeholder}
        />
        {photos}
      </NestedItem>
    );
  }

  function sectionItem(
    section: keyof WebsiteSections,
    label: string,
    value: string,
    placeholder: string,
    onText: (value: string) => void,
  ) {
    return (
      <NestedItem
        label={label}
        checked={sections[section]}
        onCheckedChange={(v) => patchSections({ [section]: v })}
      >
        <Textarea
          plain
          inputClassName="we-blocks__textarea"
          value={value}
          onChange={(e) => onText(e.target.value)}
          placeholder={placeholder}
        />
      </NestedItem>
    );
  }

  const eventLabel =
    eventToDelete === null
      ? ""
      : content.scheduleItems[eventToDelete]?.title.trim() ||
        `Подія ${eventToDelete + 1}`;

  return (
    <section className="we-blocks" aria-labelledby="we-blocks-title">
      <div className="we-blocks__head">
        <h1 id="we-blocks-title" className="we-blocks__title">
          Оберіть блоки для сайту
        </h1>
        <p className="we-blocks__text">
          Оберіть, що ви хочете показувати на вашому запрошенні
        </p>
      </div>

      <div className="we-blocks__list">
        <Block
          id="hero"
          label="Перший екран"
          open={openId === "hero"}
          onToggleOpen={() => toggleOpen("hero")}
        >
          <TextInput
            size="s"
            label="Імʼя нареченої"
            value={brideName}
            onChange={(e) => onNamesChange(e.target.value, groomName)}
          />
          <TextInput
            size="s"
            label="Імʼя нареченого"
            value={groomName}
            onChange={(e) => onNamesChange(brideName, e.target.value)}
          />
          <DateInput
            label="Дата"
            inputClassName="fata-date-input__control--m"
            value={dateLabelToIso(content.dateLabel)}
            onChange={(e) => {
              const m = e.target.value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
              if (m) patch({ dateLabel: `${m[3]}.${m[2]}.${m[1]}` });
            }}
          />
          <WebsiteImageField
            label="Головне фото"
            value={content.heroImageUrl}
            onChange={(url) => patch({ heroImageUrl: url })}
            hint="До 500 КБ — великі фото стиснемо автоматично"
          />
        </Block>

        <Block
          id="timer"
          label="Таймер"
          enabled={Boolean(content.timerEnabled)}
          onEnabledChange={(v) => patch({ timerEnabled: v })}
        />

        <Block
          id="schedule"
          label="Розклад"
          open={openId === "schedule"}
          onToggleOpen={() => toggleOpen("schedule")}
          enabled={sections.schedule}
          onEnabledChange={(v) => {
            patchSections({ schedule: v });
            openOnToggle("schedule", v);
          }}
        >
          {content.scheduleItems.map((item, index) => (
            <div key={`event-${index}`} className="we-blocks__event">
              <div className="we-blocks__event-head">
                <p className="we-blocks__event-title">Подія {index + 1}</p>
                <button
                  type="button"
                  className="we-trash"
                  aria-label={`Видалити подію ${index + 1}`}
                  onClick={() => askRemoveEvent(index)}
                >
                  <IconTrash size={14} />
                </button>
              </div>
              <div className="we-blocks__event-grid">
                <Select
                  size="s"
                  label="Час"
                  value={item.time}
                  onChange={(e) => updateEvent(index, { time: e.target.value })}
                >
                  <option value="">00:00</option>
                  {item.time && !TIME_OPTIONS.includes(item.time) ? (
                    <option value={item.time}>{item.time}</option>
                  ) : null}
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
                <TextInput
                  size="s"
                  label="Подія"
                  value={item.title}
                  onChange={(e) =>
                    updateEvent(index, { title: e.target.value })
                  }
                  placeholder="Наприклад: Церемонія"
                />
                <TextInput
                  size="s"
                  label="Локація"
                  value={item.detail}
                  onChange={(e) =>
                    updateEvent(index, { detail: e.target.value })
                  }
                  placeholder="Наприклад: садиба «Веселка», Львів"
                />
              </div>
            </div>
          ))}
          <button type="button" className="we-blocks__add" onClick={addEvent}>
            + Додати подію
          </button>
          <WebsiteImageField
            label="Фото біля розкладу"
            value={content.coupleImageUrl}
            onChange={(url) => patch({ coupleImageUrl: url })}
          />
        </Block>

        <Block
          id="about"
          label="Про нас"
          open={openId === "about"}
          onToggleOpen={() => toggleOpen("about")}
          enabled={sections.story}
          onEnabledChange={(v) => {
            patchSections({ story: v });
            openOnToggle("about", v);
          }}
        >
          <NestedItem
            label="Наша історія"
            checked={sections.story}
            onCheckedChange={(v) => patchSections({ story: v })}
          >
            <Textarea
              plain
              inputClassName="we-blocks__textarea"
              value={content.storyBody}
              onChange={(e) => patch({ storyBody: e.target.value })}
              placeholder="Наприклад: Ми познайомились…"
            />
            <WebsiteImageField
              label="Фото історії"
              value={content.storyImageUrl}
              onChange={(url) => patch({ storyImageUrl: url })}
            />
          </NestedItem>
          {textItem(
            "subheadline",
            "Про наречену",
            "Наприклад: Наречена любить…",
            <WebsiteImageField
              label="Фото нареченої"
              value={content.brideImageUrl}
              onChange={(url) => patch({ brideImageUrl: url })}
            />,
          )}
          {textItem(
            "groomBio",
            "Про нареченого",
            "Наприклад: Наречений полюбляє…",
            <WebsiteImageField
              label="Фото нареченого"
              value={content.galleryImages[0] ?? ""}
              onChange={(url) => setGalleryImage(0, url)}
            />,
          )}
          {textItem(
            "proposalBody",
            "Як відбулась пропозиція",
            "Наприклад: Ми поїхали в гори…",
            <>
              <WebsiteImageField
                label={mobilePreview ? "Фото зверху" : "Фото зліва"}
                value={content.galleryImages[1] ?? ""}
                onChange={(url) => setGalleryImage(1, url)}
              />
              <WebsiteImageField
                label={mobilePreview ? "Фото знизу" : "Фото справа"}
                value={content.galleryImages[2] ?? ""}
                onChange={(url) => setGalleryImage(2, url)}
              />
            </>,
          )}
        </Block>

        <Block
          id="details"
          label="Деталі весілля"
          open={openId === "details"}
          onToggleOpen={() => toggleOpen("details")}
          enabled={detailsOn}
          onEnabledChange={(v) => {
            toggleDetails(v);
            openOnToggle("details", v);
          }}
        >
          {sectionItem(
            "registry",
            "Що дарувати",
            content.registryBody,
            "Наприклад: не приносьте квіти, а приносьте донати, на зоні церемонії буде скринька для збору донатів",
            (registryBody) => patch({ registryBody }),
          )}
          {sectionItem(
            "dressCode",
            "Дрескод",
            content.dressCodeBody,
            "Наприклад: приходьте в світлому",
            (dressCodeBody) => patch({ dressCodeBody }),
          )}
          {sectionItem(
            "travel",
            "Контакти організаторів",
            content.travelBody,
            "Наприклад: телефон координатора…",
            (travelBody) => patch({ travelBody }),
          )}
          {sectionItem(
            "gallery",
            "Дитячі зони",
            content.galleryTitle,
            "Наприклад: буде няня та ігрова зона…",
            (galleryTitle) => patch({ galleryTitle }),
          )}
          {sectionItem(
            "qa",
            OTHER_TITLE,
            content.qaItems[0]?.answer ?? "",
            "Наприклад: додаткові деталі…",
            (answer) =>
              patch({
                qaItems: [
                  { question: OTHER_TITLE, answer },
                  ...content.qaItems.slice(1),
                ],
              }),
          )}
        </Block>

        {/* На сайті це окремий блок після деталей, тож і тут — свій перемикач. */}
        <Block
          id="rsvp"
          label="Підтвердіть присутність"
          open={openId === "rsvp"}
          onToggleOpen={() => toggleOpen("rsvp")}
          enabled={sections.rsvp}
          onEnabledChange={(v) => {
            patchSections({ rsvp: v });
            openOnToggle("rsvp", v);
          }}
        >
          <Textarea
            plain
            inputClassName="we-blocks__textarea"
            value={content.rsvpBody}
            onChange={(e) => patch({ rsvpBody: e.target.value })}
            placeholder="Наприклад: просимо підтвердити присутність до 1 серпня"
          />
          <TextInput
            size="s"
            label="Дата «До…»"
            value={content.rsvpDeadline ?? ""}
            onChange={(e) => patch({ rsvpDeadline: e.target.value })}
            placeholder="15.06.2027"
          />
        </Block>
      </div>

      <DeleteConfirmModal
        open={eventToDelete !== null}
        title="Видалити подію?"
        description={`«${eventLabel}» зникне з розкладу.`}
        onClose={() => setEventToDelete(null)}
        onConfirm={() => {
          if (eventToDelete !== null) removeEvent(eventToDelete);
          setEventToDelete(null);
        }}
      />
    </section>
  );
}

/** Пункт усередині блоку: тонка лінія зверху, назва зліва, перемикач справа. */
function NestedItem({
  label,
  checked,
  onCheckedChange,
  children,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div className="we-blocks__nested-item">
      <div className="we-blocks__nested-row">
        <p
          className={`we-blocks__nested-label${checked ? "" : " we-blocks__nested-label--off"}`}
        >
          {label}
        </p>
        <WebsiteToggle
          checked={checked}
          onChange={onCheckedChange}
          label={label}
        />
      </div>
      {checked && children ? (
        <div className="we-blocks__nested-body">{children}</div>
      ) : null}
    </div>
  );
}

/**
 * Біла картка блоку: назва зліва (клік розгортає), перемикач справа. Вимкнений блок не розгортається.
 * Без `onToggleOpen` — лише перемикач (таймер).
 */
function Block({
  id,
  label,
  open = false,
  onToggleOpen,
  enabled,
  onEnabledChange,
  children,
}: {
  id: BlockId;
  label: string;
  open?: boolean;
  onToggleOpen?: () => void;
  enabled?: boolean;
  onEnabledChange?: (v: boolean) => void;
  children?: ReactNode;
}) {
  const hasToggle = typeof enabled === "boolean" && Boolean(onEnabledChange);
  const off = hasToggle && !enabled;
  const canExpand = Boolean(onToggleOpen && children) && !off;
  const expanded = canExpand && open;
  const labelClass = `we-blocks__label${off ? " we-blocks__label--off" : ""}`;

  return (
    <div
      className={`we-blocks__block${expanded ? " we-blocks__block--open" : ""}`}
      data-block={id}
    >
      <div className="we-blocks__row">
        {canExpand ? (
          <button
            type="button"
            className="we-blocks__row-hit"
            onClick={onToggleOpen}
            aria-expanded={expanded}
          >
            <span className={labelClass}>{label}</span>
          </button>
        ) : (
          <span className={`we-blocks__row-hit ${labelClass}`}>{label}</span>
        )}
        {hasToggle && onEnabledChange ? (
          <WebsiteToggle
            checked={Boolean(enabled)}
            onChange={onEnabledChange}
            label={label}
          />
        ) : null}
      </div>
      {expanded ? <div className="we-blocks__body">{children}</div> : null}
    </div>
  );
}
