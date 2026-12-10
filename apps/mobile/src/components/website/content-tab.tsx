// Крок «Наповнення» — порт website-editor-content-tab.tsx.
import { useRef, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { TimeInput } from "@/components/day-plan/time-input";
import * as logic from "@/components/website/editor";
import { Block, NestedItem } from "@/components/website/editor-blocks";
import { ImageField } from "@/components/website/image-field";
import { TrashIcon } from "@/icons/row-icons";
import type { WebsiteContent, WebsiteScheduleItem, WebsiteSections } from "@/lib/website-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { ConfirmSheet } from "@/ui/confirm-sheet";
import { DateInput } from "@/ui/date-input";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Textarea } from "@/ui/textarea";
import { Pressable } from "@/ui/pressable";

type BlockId = "hero" | "schedule" | "about" | "details" | "rsvp";
type TextKey = "subheadline" | "groomBio" | "proposalBody";
type ImageKey = "heroImageUrl" | "coupleImageUrl" | "storyImageUrl" | "brideImageUrl";

type Props = {
  content: WebsiteContent;
  names: [string, string];
  onChange: (next: WebsiteContent) => void;
  onNamesChange: (bride: string, groom: string) => void;
};

export function ContentTab({ content, names, onChange, onNamesChange }: Props) {
  // Відкритий лише один блок: відкриття іншого згортає попередній.
  const [openId, setOpenId] = useState<BlockId | null>("hero");
  const open: Record<BlockId, boolean> = {
    hero: openId === "hero",
    schedule: openId === "schedule",
    about: openId === "about",
    details: openId === "details",
    rsvp: openId === "rsvp",
  };
  const sections = content.sections;
  const [bride, groom] = names;
  // Вимкнений пункт у даних — порожній текст, тож написане тримаємо тут, щоб повернути при увімкненні.
  const hiddenTexts = useRef<Partial<Record<TextKey, string>>>({});
  // Які пункти «Деталей весілля» були увімкнені до вимкнення всього блоку.
  const hiddenDetails = useRef<Partial<WebsiteSections> | null>(null);
  const [eventToDelete, setEventToDelete] = useState<number | null>(null);

  const patch = (partial: Partial<WebsiteContent>) => onChange({ ...content, ...partial });
  const patchSections = (partial: Partial<WebsiteSections>) => patch({ sections: { ...sections, ...partial } });
  const toggleOpen = (id: BlockId) => () => setOpenId((prev) => (prev === id ? null : id));
  /** Увімкнули блок — одразу розгортаємо, щоб заповнити; вимкнули — згортаємо. */
  const openOnToggle = (id: BlockId, on: boolean) => setOpenId((prev) => (on ? id : prev === id ? null : prev));
  const updateEvent = (index: number, partial: Partial<WebsiteScheduleItem>) =>
    patch({ scheduleItems: content.scheduleItems.map((item, i) => (i === index ? { ...item, ...partial } : item)) });

  const image = (key: ImageKey, label: string, hint?: string) => (
    <ImageField
      label={label}
      hint={hint}
      value={content[key]}
      testID={`website-photo-${key}`}
      onChange={(url) => patch({ [key]: url })}
    />
  );
  const gallery = (index: number, label: string) => (
    <ImageField
      label={label}
      value={content.galleryImages[index] ?? ""}
      onChange={(url) => patch({ galleryImages: logic.setGalleryImage(content.galleryImages, index, url) })}
    />
  );

  const toggleTextItem = (key: TextKey, on: boolean) => {
    if (!on) {
      hiddenTexts.current[key] = content[key];
      patch({ [key]: "" });
      return;
    }
    patch({ [key]: logic.toggleText(hiddenTexts.current[key] ?? "", true) });
  };

  const toggleDetails = (on: boolean) => {
    if (!on) {
      hiddenDetails.current = logic.pickDetails(sections);
      patch({ sections: logic.toggleDetails(sections, false) });
      return;
    }
    const remembered = hiddenDetails.current;
    patch({ sections: remembered ? { ...sections, ...remembered } : logic.toggleDetails(sections, true) });
  };

  const deleteEvent = (index: number) =>
    patch({ scheduleItems: content.scheduleItems.filter((_, i) => i !== index) });

  const textItem = (key: TextKey, label: string, placeholder: string, photos: ReactNode) => (
    <NestedItem
      label={label}
      testID={`website-nested-${key}`}
      value={content[key].length > 0}
      onChange={(on) => toggleTextItem(key, on)}
    >
      <Textarea
        value={logic.shownText(content[key])}
        placeholder={placeholder}
        testID={`website-text-${key}`}
        // Порожній текст вимикає пункт, тож стертий до кінця лишаємо пробілом (як у вебі).
        onChangeText={(value) => patch({ [key]: value || " " })}
      />
      {photos}
    </NestedItem>
  );

  const sectionItem = (
    section: keyof WebsiteSections,
    label: string,
    value: string,
    placeholder: string,
    onText: (value: string) => void,
    extra?: ReactNode,
  ) => (
    <NestedItem
      label={label}
      testID={`website-nested-${section}`}
      value={sections[section]}
      onChange={(on) => patchSections({ [section]: on })}
    >
      {extra}
      <Textarea value={value} placeholder={placeholder} testID={`website-text-${section}`} onChangeText={onText} />
    </NestedItem>
  );

  return (
    <View style={styles.root}>
      <Text variant="editorTitle">Оберіть блоки для сайту</Text>
      <Text color={cabinet.textSubtle}>Оберіть, що ви хочете показувати на вашому запрошенні</Text>

      <Block id="hero" label="Перший екран" open={open.hero} onToggleOpen={toggleOpen("hero")}>
        <TextInput size="m" label="Імʼя нареченої" value={bride} testID="website-bride" onChangeText={(v) => onNamesChange(v, groom)} />
        <TextInput size="m" label="Імʼя нареченого" value={groom} testID="website-groom" onChangeText={(v) => onNamesChange(bride, v)} />
        <DateInput
          label="Дата"
          value={logic.dateLabelToIso(content.dateLabel)}
          testID="website-date"
          onChange={(iso) => {
            const dateLabel = logic.isoToDateLabel(iso);
            if (dateLabel) patch({ dateLabel });
          }}
        />
        {image("heroImageUrl", "Головне фото", "До 500 КБ — великі фото стиснемо автоматично")}
      </Block>

      <Block
        id="timer"
        label="Таймер"
        enabled={Boolean(content.timerEnabled)}
        onEnabledChange={(timerEnabled) => patch({ timerEnabled })}
      />

      <Block
        id="schedule"
        label="Розклад"
        open={open.schedule}
        onToggleOpen={toggleOpen("schedule")}
        enabled={sections.schedule}
        onEnabledChange={(schedule) => {
          patchSections({ schedule });
          openOnToggle("schedule", schedule);
        }}
      >
        {content.scheduleItems.map((item, index) => (
          <View key={index} style={styles.event}>
            <View style={styles.eventHead}>
              <Text color={cabinet.textMuted}>{`Подія ${index + 1}`}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Видалити подію ${index + 1}`}
                testID={`website-event-delete-${index}`}
                hitSlop={spacing.lg}
                style={styles.trash}
                onPress={() => (logic.isEmptyEvent(item) ? deleteEvent(index) : setEventToDelete(index))}
              >
                <TrashIcon color={brand.blaze} />
              </Pressable>
            </View>
            <View style={styles.eventRow}>
              <View style={styles.time}>
                <TimeInput size="m" label="Час" value={item.time} onChange={(time) => updateEvent(index, { time })} />
              </View>
              <View style={styles.flex}>
                <TextInput
                  size="m"
                  label="Подія"
                  value={item.title}
                  placeholder="Церемонія"
                  testID={`website-event-title-${index}`}
                  onChangeText={(title) => updateEvent(index, { title })}
                />
              </View>
            </View>
            <TextInput
              size="m"
              label="Локація"
              value={item.detail}
              placeholder="Адреса або локація"
              onChangeText={(detail) => updateEvent(index, { detail })}
            />
          </View>
        ))}
        <Button
          tone="ghost"
          size="s"
          testID="website-event-add"
          onPress={() => patch({ scheduleItems: [...content.scheduleItems, { time: "", title: "", detail: "" }] })}
        >
          + Додати подію
        </Button>
        {image("coupleImageUrl", "Фото біля розкладу")}
      </Block>

      <Block
        id="about"
        label="Про нас"
        open={open.about}
        onToggleOpen={toggleOpen("about")}
        enabled={sections.story}
        onEnabledChange={(story) => {
          patchSections({ story });
          openOnToggle("about", story);
        }}
      >
        {sectionItem(
          "story",
          "Наша історія",
          content.storyBody,
          "Наприклад: Ми познайомились…",
          (storyBody) => patch({ storyBody }),
          image("storyImageUrl", "Фото історії"),
        )}
        {textItem("subheadline", "Про наречену", "Наприклад: Наречена любить…", image("brideImageUrl", "Фото нареченої"))}
        {textItem("groomBio", "Про нареченого", "Наприклад: Наречений полюбляє…", gallery(0, "Фото нареченого"))}
        {textItem(
          "proposalBody",
          "Як відбулась пропозиція",
          "Наприклад: Ми поїхали в гори…",
          <>
            {gallery(1, "Фото зверху")}
            {gallery(2, "Фото знизу")}
          </>,
        )}
      </Block>

      <Block
        id="details"
        label="Деталі весілля"
        open={open.details}
        onToggleOpen={toggleOpen("details")}
        enabled={logic.detailsOn(sections)}
        onEnabledChange={(on) => {
          toggleDetails(on);
          openOnToggle("details", on);
        }}
      >
        {sectionItem(
          "registry",
          "Що дарувати",
          content.registryBody,
          "Наприклад: не приносьте квіти, а приносьте донати, на зоні церемонії буде скринька для збору донатів",
          (registryBody) => patch({ registryBody }),
        )}
        {sectionItem("dressCode", "Дрескод", content.dressCodeBody, "Наприклад: приходьте в світлому", (dressCodeBody) =>
          patch({ dressCodeBody }),
        )}
        {sectionItem("travel", "Контакти організаторів", content.travelBody, "Наприклад: телефон координатора…", (travelBody) =>
          patch({ travelBody }),
        )}
        {sectionItem("gallery", "Дитячі зони", content.galleryTitle, "Наприклад: буде няня та ігрова зона…", (galleryTitle) =>
          patch({ galleryTitle }),
        )}
        {sectionItem("qa", "Інше", content.qaItems[0]?.answer ?? "", "Наприклад: додаткові деталі…", (answer) =>
          patch({ qaItems: logic.setOtherAnswer(content.qaItems, answer) }),
        )}
      </Block>

      {/* На сайті це окремий блок після деталей, тож і тут — свій перемикач. */}
      <Block
        id="rsvp"
        label="Підтвердіть присутність"
        open={open.rsvp}
        onToggleOpen={toggleOpen("rsvp")}
        enabled={sections.rsvp}
        onEnabledChange={(rsvp) => {
          patchSections({ rsvp });
          openOnToggle("rsvp", rsvp);
        }}
      >
        <Textarea
          value={content.rsvpBody}
          placeholder="Наприклад: просимо підтвердити присутність до 1 серпня"
          testID="website-text-rsvp"
          onChangeText={(rsvpBody) => patch({ rsvpBody })}
        />
        <TextInput
          size="m"
          label="Дата «До…»"
          value={content.rsvpDeadline ?? ""}
          placeholder="15.06.2027"
          onChangeText={(rsvpDeadline) => patch({ rsvpDeadline })}
        />
      </Block>

      <ConfirmSheet
        open={eventToDelete !== null}
        title="Видалити подію?"
        description={`«${content.scheduleItems[eventToDelete ?? 0]?.title || `Подія ${(eventToDelete ?? 0) + 1}`}» зникне з розкладу.`}
        confirmLabel="Так, видалити"
        onClose={() => setEventToDelete(null)}
        onConfirm={() => {
          if (eventToDelete !== null) deleteEvent(eventToDelete);
          setEventToDelete(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  // Подія — без своєї картки, відділена лінією, як підпункти інших блоків.
  event: { gap: spacing.lg, paddingTop: spacing.xl, borderTopWidth: 1, borderColor: cabinet.editorLine },
  eventHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eventRow: { flexDirection: "row", gap: spacing.lg },
  time: { width: 110 },
  flex: { flex: 1 },
  trash: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radii.lg, backgroundColor: cabinet.editorTrash },
});
