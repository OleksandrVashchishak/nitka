// Типографіка кабінету (мобільний адаптив). Джерело — SCSS кабінету та ui-кіту.
//
// --font-sans (основний текст) = Montserrat (OFL, @expo-google-fonts/montserrat).
// --font-akzidenz (заголовки, кнопки) = Akzidenz Grotesk Pro — комерційний шрифт,
// ліцензія на вбудовування в апку не з'ясована (PLAN.md, «Відкриті питання»).
// Поки на його місці Montserrat того ж накреслення; підміна — тільки в `families`.
import type { TextStyle } from "react-native";

export const families = {
  sansRegular: "Montserrat_400Regular",
  sansMedium: "Montserrat_500Medium",
  sansSemiBold: "Montserrat_600SemiBold",
  sansBold: "Montserrat_700Bold",
  akzidenzItalic: "Montserrat_400Regular_Italic",
  akzidenzMediumItalic: "Montserrat_500Medium_Italic",
  akzidenzBoldItalic: "Montserrat_700Bold_Italic",
} as const;

type Variant = Pick<TextStyle, "fontFamily" | "fontSize" | "lineHeight" | "letterSpacing">;

export const typography = {
  /** Заголовок сторінки: «Гості (24)», «Бюджет» (.cabinet-tasks-title) */
  title: { fontFamily: families.akzidenzBoldItalic, fontSize: 32, lineHeight: 32 },
  /** Заголовок шторки / підтвердження / back-title */
  heading: { fontFamily: families.akzidenzBoldItalic, fontSize: 24, lineHeight: 28 },
  /** Підзаголовок блоку */
  subheading: { fontFamily: families.akzidenzBoldItalic, fontSize: 18, lineHeight: 22 },
  /** Звичайний текст */
  body: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 20 },
  bodyMedium: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 20 },
  /** Підпис поля (.fata-text-input label) */
  label: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 17 },
  /** Підказка, другорядний текст */
  caption: { fontFamily: families.sansRegular, fontSize: 12, lineHeight: 16 },
  captionMedium: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 17 },
  /** Текст кнопки (.fata-button: Akzidenz 500 italic, line-height 1) */
  buttonS: { fontFamily: families.akzidenzMediumItalic, fontSize: 13, lineHeight: 13 },
  buttonM: { fontFamily: families.akzidenzMediumItalic, fontSize: 15, lineHeight: 15 },
  buttonL: { fontFamily: families.akzidenzMediumItalic, fontSize: 16, lineHeight: 16 },
} as const satisfies Record<string, Variant>;

export type TypographyVariant = keyof typeof typography;
