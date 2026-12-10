export type DesignOption = {
  id: string;
  templateId: string;
  name: string;
  description: string;
};

/** UI catalog for Design tab. templateId maps to API-supported themes. */
export const DESIGN_OPTIONS: DesignOption[] = [
  {
    id: "modern",
    templateId: "classic-white",
    name: "Сучасний",
    description: "Елегантна типографія з круглими зображеннями",
  },
  {
    id: "gentle",
    templateId: "gentle",
    name: "Ніжний",
    description: "М’які тони та квіткові візерунки",
  },
  {
    id: "botanical",
    templateId: "botanical",
    name: "Ботанічний",
    description: "Елегантні органічні лінії листя та мінімалізм",
  },
  {
    id: "fashionable",
    templateId: "fashion",
    name: "Фешенебельний",
    description: "Вишуканий дизайн у червоному кольорі",
  },
];

/** Не тема, а замовлення: замість превʼю показуємо форму заявки. */
export const CUSTOM_DESIGN = {
  id: "custom",
  name: "Кастомний дизайн",
  description: "Ви можете замовити у нас оригінальний дизайн сайту саме для вас",
  thumb: "/website/custom-design.jpg",
};

/** Мініатюри колажу у формі заявки (як у Figma: ніжний, сучасний, фешенебельний). */
export const CUSTOM_DESIGN_COLLAGE = [
  "/website/custom-design-thumb-1.jpg",
  "/website/custom-design-thumb-2.jpg",
  "/website/custom-design-thumb-3.jpg",
];

export function designIdFromTemplate(templateId: string) {
  return (
    DESIGN_OPTIONS.find((d) => d.templateId === templateId)?.id ??
    DESIGN_OPTIONS[0].id
  );
}
