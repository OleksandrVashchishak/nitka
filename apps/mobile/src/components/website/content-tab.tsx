// Крок «Наповнення» — порт website-editor-content-tab.tsx.
import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { TimeInput } from "@/components/day-plan/time-input";
import * as logic from "@/components/website/editor";
import { Block, NestedItem } from "@/components/website/editor-blocks";
import { ImageField } from "@/components/website/image-field";
import { TrashIcon } from "@/icons/row-icons";
import type { WebsiteContent, WebsiteScheduleItem, WebsiteSections } from "@/lib/website-api";
import { brand, cabinet, radii, spacing } from "@/theme";
import { Button } from "@/ui/button";
import { DateInput } from "@/ui/date-input";
import { Text } from "@/ui/text";
import { TextInput } from "@/ui/text-input";
import { Textarea } from "@/ui/textarea";
import { Pressable } from "@/ui/pressable";

type BlockId = "hero" | "schedule" | "about" | "details";
type ImageKey = "heroImageUrl" | "coupleImageUrl" | "storyImageUrl" | "brideImageUrl";

type Props = {
  content: WebsiteContent;
  names: [string, string];
  onChange: (next: WebsiteContent) => void;
  onNamesChange: (bride: string, groom: string) => void;
};

export function ContentTab({ content, names, onChange, onNamesChange }: Props) {
  const [open, setOpen] = useState<Record<BlockId, boolean>>({ hero: true, schedule: false, about: false, details: false });
  const sections = content.sections;
  const [bride, groom] = names;

  const patch = (partial: Partial<WebsiteContent>) => onChange({ ...content, ...partial });
  const patchSections = (partial: Partial<WebsiteSections>) => patch({ sections: { ...sections, ...partial } });
  const toggleOpen = (id: BlockId) => () => setOpen((prev) => ({ ...prev, [id]: !prev[id] }));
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

  const textItem = (key: "subheadline" | "groomBio" | "proposalBody", label: string, placeholder: string, photos: ReactNode) => (
    <NestedItem
      label={label}
      testID={`website-nested-${key}`}
      value={content[key].length > 0}
      onChange={(on) => patch({ [key]: logic.toggleText(content[key], on) })}
    >
      <Textarea
        value={logic.shownText(content[key])}
        placeholder={placeholder}
        testID={`website-text-${key}`}
        onChangeText={(value) => patch({ [key]: value })}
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
      <Text color={cabinet.textSubtle}>Оберіть що ви хочете показувати на вашому запрошенні</Text>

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
        onEnabledChange={(schedule) => patchSections({ schedule })}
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
                onPress={() => patch({ scheduleItems: content.scheduleItems.filter((_, i) => i !== index) })}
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
        onEnabledChange={(story) => patchSections({ story })}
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
        onEnabledChange={(on) => patch({ sections: logic.toggleDetails(sections, on) })}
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
        {sectionItem(
          "rsvp",
          "Підтвердіть присутність",
          content.rsvpBody,
          "Наприклад: просимо підтвердити присутність до 1 серпня",
          (rsvpBody) => patch({ rsvpBody }),
          <TextInput
            size="m"
            label="Дата «До…»"
            value={content.rsvpDeadline ?? ""}
            placeholder="15.06.2027"
            onChangeText={(rsvpDeadline) => patch({ rsvpDeadline })}
          />,
        )}
        {sectionItem("qa", "Інша", content.qaItems[0]?.answer ?? "", "Наприклад: додаткові деталі…", (answer) =>
          patch({ qaItems: logic.setOtherAnswer(content.qaItems, answer) }),
        )}
      </Block>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl },
  event: { gap: spacing.lg, padding: spacing.xl, borderRadius: radii.lg, borderWidth: 1, borderColor: cabinet.editorLine, backgroundColor: cabinet.surface },
  eventHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eventRow: { flexDirection: "row", gap: spacing.lg },
  time: { width: 110 },
  flex: { flex: 1 },
  trash: { width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: radii.lg, backgroundColor: cabinet.editorTrash },
});
