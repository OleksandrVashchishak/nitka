// Типографіка кабінету (мобільний адаптив). Джерело — SCSS кабінету та ui-кіту.
//
// --font-sans (основний текст) = Montserrat (OFL, @expo-google-fonts/montserrat).
// Akzidenz Grotesk Pro (вебу) в апку не вбудовуємо: платна ліцензія на апку (DECISIONS.md №20).
// Замість нього: заголовки сторінок / шторок / порожніх станів і кнопки — Montserrat 600 italic
// (20 і 14 px), решта місць Akzidenz — Unbounded (OFL, @expo-google-fonts/unbounded).
import type { TextStyle } from "react-native";

/**
 * Межі масштабу системного шрифту (`maxFontSizeMultiplier`). Звичайний текст росте на весь
 * стандартний діапазон iOS (до xxxL ≈ 1.35) і трохи далі; великі заголовки, поля фіксованої
 * висоти й «хром» (таб-бар, таби, кнопки в шапці, чипи) — менше, бо інакше обрізаються.
 */
export const fontScale = {
  text: 1.5,
  /** Варіанти від `displayFrom` px і більші */
  display: 1.2,
  displayFrom: 24,
  input: 1.3,
  chrome: 1.2,
  /** Літери в кружечках, бейджі й підписи таб-бару (як у нативному таб-барі iOS) — не ростуть */
  fixed: 1,
  /** Заголовок шапки в один рядок поруч з кнопками: стискається до цієї частки, далі — «…» */
  headerMin: 0.8,
} as const;

export const families = {
  sansRegular: "Montserrat_400Regular",
  sansMedium: "Montserrat_500Medium",
  sansSemiBold: "Montserrat_600SemiBold",
  sansBold: "Montserrat_700Bold",
  sansSemiBoldItalic: "Montserrat_600SemiBold_Italic",
  sansBoldItalic: "Montserrat_700Bold_Italic",
  /** Замість Akzidenz там, де це не заголовок і не кнопка */
  unboundedRegular: "Unbounded_400Regular",
  unboundedMedium: "Unbounded_500Medium",
  unboundedBold: "Unbounded_700Bold",
  /** --font-script (Cormorant Garamond 600 italic): привітання після весілля */
  scriptSemiBoldItalic: "CormorantGaramond_600SemiBold_Italic",
} as const;

type Variant = Pick<TextStyle, "fontFamily" | "fontSize" | "lineHeight" | "letterSpacing">;

export const typography = {
  /** Заголовок екранів входу (.login-title: display 400, 28/1.1) */
  display: { fontFamily: families.unboundedRegular, fontSize: 28, lineHeight: 35 },
  /** Заголовок сторінки: «Гості (24)», «Бюджет» (.cabinet-tasks-title) */
  title: { fontFamily: families.sansSemiBoldItalic, fontSize: 20, lineHeight: 24 },
  /** Заголовок шторки / підтвердження / back-title */
  heading: { fontFamily: families.sansSemiBoldItalic, fontSize: 20, lineHeight: 24 },
  /** Підзаголовок блоку */
  subheading: { fontFamily: families.unboundedBold, fontSize: 18, lineHeight: 23 },
  /** Звичайний текст */
  body: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 20 },
  bodyMedium: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 20 },
  /** Підпис поля (.fata-text-input label) */
  label: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 17 },
  /** Підказка, другорядний текст */
  caption: { fontFamily: families.sansRegular, fontSize: 12, lineHeight: 16 },
  captionMedium: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 18 },
  /** 13/400: «або», підказки полів */
  small: { fontFamily: families.sansRegular, fontSize: 13, lineHeight: 17 },
  /** Ввід у полях l/m (.fata-text-input__control--l: 14/17) */
  input: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 17 },
  /** Підпис у тості (11/600, uppercase, tracking 0.14em) */
  overline: { fontFamily: families.sansSemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 1.5 },
  /** Підпис активного табу нижнього меню (Figma Tab_Active: 12/700) */
  navLabel: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 14 },
  /** Підпис неактивного табу (Figma Tab: 12/500) */
  navLabelInactive: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 14 },
  /** Заголовок екрана «Ще» (Figma mobile-more: Montserrat 24/600) */
  moreTitle: { fontFamily: families.sansSemiBold, fontSize: 24, lineHeight: 28 },
  /** Пункт меню «Ще» (.cabinet-more-item: 18/500, 1.2) */
  moreItem: { fontFamily: families.sansMedium, fontSize: 18, lineHeight: 22 },
  /** Службовий пункт «Ще» (Налаштування, Підтримка, Відгуки): тихіший за інструменти */
  moreServiceItem: { fontFamily: families.sansMedium, fontSize: 15, lineHeight: 18 },
  /** Ім'я в рядку списку (.cabinet-guest-name: 14/500, 1.2) */
  rowTitle: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 17 },
  /** Статус у рядку (.cabinet-guest-status на мобілці: 13/500) */
  rowStatus: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
  /** Чіп фільтрів / сортування (.cabinet-tasks-chip: 12/600) */
  chip: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 15 },
  /** Значення в чіпі-дропдауні сортування (Figma Dropdown: Montserrat 12/500) */
  selectChip: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 15 },
  /** Буква в аватарці сторони (.responsible-avatar: 12/700) */
  avatar: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 14 },
  /** Заголовок групи у шторці фільтрів (14/700, uppercase, tracking 1px) */
  groupTitle: { fontFamily: families.sansBold, fontSize: 14, lineHeight: 17, letterSpacing: 1 },
  /** Заголовок порожнього пошуку (.cabinet-search-empty__title: 15) */
  emptyTitle: { fontFamily: families.sansSemiBold, fontSize: 15, lineHeight: 20 },
  /** Заголовок блоку форми (.cabinet-guests-invite-title: 14/700, uppercase, 0.12em) */
  boxTitle: { fontFamily: families.sansBold, fontSize: 14, lineHeight: 17, letterSpacing: 1.7 },
  /** Підпис поля в блоці (.cabinet-guests-invite-method-field label: 12/700, uppercase, 0.12em) */
  boxLabel: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 15, letterSpacing: 1.4 },
  /** Варіант у сегментованих чіпах (.cabinet-guests-method: 13/500) */
  segment: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
  /** Компактні чіпи (.cabinet-guests-age-toggle button на мобілці: 12/500) */
  segmentS: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 15 },
  /** Підпис групи в онбордингу: «В якому ви статусі?» (13/600, uppercase, 0.1em) */
  sectionLabel: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 16, letterSpacing: 1.3 },
  /** Підпис питання в онбордингу (labelClass: 13/600, line-height 1) */
  labelS: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 16 },
  /** Крок степера реєстрації (12/600, line-height 1) */
  step: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 14 },
  /** Сповіщення (notifications.scss): текст картки 13/18 */
  notifText: { fontFamily: families.sansRegular, fontSize: 13, lineHeight: 18 },
  notifTextStrong: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 18 },
  /** Час картки, «Це всі сповіщення…» (11/400) */
  notifTime: { fontFamily: families.sansRegular, fontSize: 11, lineHeight: 14 },
  /** «СЬОГОДНІ» / «РАНІШЕ» (10/600, tracking 0.6px) */
  notifGroup: { fontFamily: families.sansSemiBold, fontSize: 10, lineHeight: 12, letterSpacing: 0.6 },
  /** Кнопка картки й «Прочитати всі» (12/600) */
  notifButton: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 15 },
  /** Літера партнера в колі (14/600) */
  notifLetter: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 17 },
  /** «Поки тихо» (16/600) */
  notifEmptyTitle: { fontFamily: families.sansSemiBold, fontSize: 16, lineHeight: 20 },
  /** Лічильник на дзвіночку (.cabinet-bell-badge: 10/700) */
  bellBadge: { fontFamily: families.sansBold, fontSize: 10, lineHeight: 12 },
  /** «…вітаємо Вас з одруженням!» (.cabinet-post-title на мобілці: script 600 italic 32/42) */
  script: { fontFamily: families.scriptSemiBoldItalic, fontSize: 32, lineHeight: 42 },
  /** Привітання після весілля: Montserrat 600 italic */
  postHeadline: { fontFamily: families.sansSemiBoldItalic, fontSize: 24, lineHeight: 30 },
  /** Текст картки підсумку (.cabinet-post-card-text: 18/700, 1.5) */
  cardValue: { fontFamily: families.sansBold, fontSize: 18, lineHeight: 27 },
  /** Звичайний текст 14 з line-height 1.5 (.cabinet-post-thanks) */
  bodyRelaxed: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 21 },
  /** Кнопки після весілля (.cabinet-post-btn: Akzidenz 500 italic 14/16) */
  buttonPost: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  /** «Привіт, Олена!» (.cabinet-overview-greeting h1: display 400 italic 32, line-height 1) */
  greeting: { fontFamily: families.unboundedRegular, fontSize: 26, lineHeight: 33 },
  /** Жирне в тексті 14/1.4 (<strong> у привітанні: «150 днів») */
  bodyBold: { fontFamily: families.sansBold, fontSize: 14, lineHeight: 20 },
  /** Рядки карток Огляду: 14/400, line-height 1 (.cabinet-overview-guests-label, -day-plan-event) */
  bodyTight: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 17 },
  /** Підпис 14/500, line-height 1 (.cabinet-stat-label, .cabinet-side-progress-label / -meta) */
  labelM: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 17 },
  /** Число 14/700 (.cabinet-overview-guests-value, -day-plan-time, -badge) */
  valueS: { fontFamily: families.sansBold, fontSize: 14, lineHeight: 17 },
  /** Посилання карток 14/600 з підкресленням (.cabinet-stat-link, -guests-link, -day-plan-link) */
  link: { fontFamily: families.sansSemiBold, fontSize: 14, lineHeight: 17 },
  /** Число картки витрат / підрядників / гостей (.cabinet-stat-value: 24/600, line-height 1) */
  statValue: { fontFamily: families.sansSemiBold, fontSize: 24, lineHeight: 28 },
  /** Заклик у картці (.cabinet-stat-cta-title: 16/600, 1.25) */
  ctaTitle: { fontFamily: families.sansSemiBold, fontSize: 16, lineHeight: 20 },
  /** Заголовок картки Огляду (.cabinet-overview-guests-title, -day-plan-title: 22/600) */
  cardTitle: { fontFamily: families.sansSemiBold, fontSize: 22, lineHeight: 26 },
  /** Відсоток готовності (.cabinet-side-progress-value: display 500 30, line-height 1) */
  progressValue: { fontFamily: families.unboundedMedium, fontSize: 30, lineHeight: 37 },
  /** «3/10» у картці готовності (.cabinet-side-progress-ratio: 16/700) */
  ratio: { fontFamily: families.sansBold, fontSize: 16, lineHeight: 19 },
  /** Назва задачі (.cabinet-task-title: 14/500, 1.25) */
  taskTitle: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 18 },
  /** Тег категорії задачі (.cabinet-task-tag: 11/600, line-height 1) */
  tag: { fontFamily: families.sansSemiBold, fontSize: 11, lineHeight: 13 },
  /** Дата задачі (.cabinet-task-date: 12/400, line-height 1) */
  taskDate: { fontFamily: families.sansRegular, fontSize: 12, lineHeight: 14 },
  /** Текст кнопки (.fata-button: Akzidenz 500 italic, line-height 1) */
  buttonS: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  buttonM: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  buttonL: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  /** Розумне планування: пункт вибору (.smart-plan-option: 15/400, 1.5) */
  planOption: { fontFamily: families.sansRegular, fontSize: 15, lineHeight: 22 },
  /** Розумне планування: назва блоку кроку 2 (.smart-plan-group-head: display 500 italic 18, 1.5) */
  planGroup: { fontFamily: families.unboundedMedium, fontSize: 18, lineHeight: 27 },
  /** Розумне планування: підпис кроку (.smart-plan-step-label: 12/500, line-height 1) */
  planStep: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 14 },
  /** Банер розумного планування на Завданнях (.cabinet-smart-banner h3: display 500 italic 22, 1.2) */
  bannerTitle: { fontFamily: families.sansSemiBoldItalic, fontSize: 20, lineHeight: 24 },
  /** Текст банера (.cabinet-smart-banner p: 14/400, 1.45) */
  bannerText: { fontFamily: families.sansRegular, fontSize: 14, lineHeight: 20 },
  /** Назва витрати (.cabinet-budget-title на мобілці: 18/600) */
  budgetTitle: { fontFamily: families.sansSemiBold, fontSize: 18, lineHeight: 22 },
  /** Сума витрати (.cabinet-budget-amount на мобілці: 18/700) */
  budgetAmount: { fontFamily: families.sansBold, fontSize: 18, lineHeight: 22 },
  /** Число в картці підсумку (.cabinet-budget-stat-value на мобілці: display 16/500 → Unbounded, DECISIONS №20) */
  budgetStat: { fontFamily: families.unboundedMedium, fontSize: 16, lineHeight: 20 },
  /** Число лічильника підрядників (.cabinet-vendors-stat-value: akzidenz 500 24) */
  /** Цифри підсумків після весілля: гості · підрядники · бюджет в один рядок */
  postStat: { fontFamily: families.unboundedMedium, fontSize: 22, lineHeight: 28 },
  vendorStat: { fontFamily: families.unboundedMedium, fontSize: 24, lineHeight: 30 },
  /** «Змінити список типів…» (.cabinet-vendors-edit-plan: 13/600) */
  linkS: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 16 },
  /** Тип у списку плану (.cabinet-vendors-plan-item на мобілці: 15/500) */
  planItem: { fontFamily: families.sansMedium, fontSize: 15, lineHeight: 20 },
  /** Час події плану дня (.cabinet-day-plan-time на мобілці: 12/700, line-height 16) */
  dayPlanTime: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 16 },
  /** Бейдж статусу сайту (.ws-badge: 12/800, uppercase) */
  siteBadge: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 17 },
  /** Пункт хабу Налаштувань і «Вийти з акаунту» (.cabinet-settings-nav-item на мобілці: 16/500) */
  settingsItem: { fontFamily: families.sansMedium, fontSize: 16, lineHeight: 20 },
  /** Бейдж «Підтверджено» (.cabinet-settings-partner-badge: 12/500) */
  badge: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 14 },
  /** Розсадка: заголовок порожнього стану (.cabinet-seating-empty h2: Akzidenz 700, прямий, 24) */
  seatEmptyTitle: { fontFamily: families.unboundedBold, fontSize: 24, lineHeight: 30 },
  /** Розсадка: заголовок кроку візарда (.seat-wiz-title на мобілці: Akzidenz 500 italic 24, line-height 1) */
  seatTitle: { fontFamily: families.sansSemiBoldItalic, fontSize: 20, lineHeight: 24 },
  /** Підпис і цифра неактивного кроку (.seat-wiz-step-label на мобілці: 11/600) */
  seatStep: { fontFamily: families.sansSemiBold, fontSize: 11, lineHeight: 13 },
  /** Заголовок картки (.seat-wiz-card-title на мобілці: 18/600, 1.5) */
  seatCardTitle: { fontFamily: families.sansSemiBold, fontSize: 18, lineHeight: 27 },
  /** Підводка картки (.seat-wiz-card-lead: 14/500, 1.5) */
  seatLead: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 21 },
  /** Підпис формату столів (.seat-wiz-format-label: 12/600, 1.2) */
  seatFormat: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 14 },
  /** Плашка групи гостя (.seat-wiz-assign: 10/600, uppercase, 0.02em) */
  seatAssign: { fontFamily: families.sansSemiBold, fontSize: 10, lineHeight: 12, letterSpacing: 0.2 },
  /** «Додати групу» (.seat-wiz-add-btn: 14/700 italic) */
  seatAdd: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  /** «Статус» у меню гостя (.seat-wiz-more-status__label: 11/700, uppercase) */
  seatMenuLabel: { fontFamily: families.sansBold, fontSize: 11, lineHeight: 13, letterSpacing: 0.22 },
  /** Таб плану (.seat-plan-mobile-tab: 13/500, активний 600) */
  seatPlanTab: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
  seatPlanTabActive: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 16 },
  /** Імʼя в списку плану (.seat-plan-guest-name на мобілці: 15/500) */
  seatPlanGuest: { fontFamily: families.sansMedium, fontSize: 15, lineHeight: 18 },
  /** Ініціали в аватарці гостя (.seat-plan-guest-avatar-initials: 12/600) */
  seatPlanInitials: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 14 },
  /** «Фільтри», чипи, «Показати імена» (13/500) */
  seatPlanControl: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
  /** Активний фільтр і чип групи (.seat-plan-active-chip, .seat-plan-chip: 12/500) */
  seatPlanChip: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 15 },
  /** Назва столу в табі «Столи» (.seat-plan-tables-item-name: Akzidenz 700 italic 18) */
  seatPlanTableName: { fontFamily: families.unboundedBold, fontSize: 18, lineHeight: 23 },
  /** «Групи» над чипами на карті (.seat-plan-groups-head на мобілці: 18/600) */
  seatPlanGroupsHead: { fontFamily: families.sansSemiBold, fontSize: 18, lineHeight: 22 },
  /** «Не збережено» (.seat-plan-autosave: 12/500) */
  seatPlanAutosave: { fontFamily: families.sansMedium, fontSize: 12, lineHeight: 14 },
  /** «Додати стіл» (.seat-plan-btn на мобілці: 13/600) */
  seatPlanButton: { fontFamily: families.sansSemiBold, fontSize: 13, lineHeight: 16 },
  /** «Скоро буде!» у меню «Дизайн для друку» (.seat-plan-print-dropdown__badge: 11/600, 1.2) */
  /** «Оберіть дизайн» іменних карток (.name-cards-editor__title на мобілці: 24/700, 1.2) */
  nameCardsTitle: { fontFamily: families.sansBold, fontSize: 24, lineHeight: 29 },
  /** Підводка (.name-cards-editor__lead: 14/500, 1.4) */
  nameCardsLead: { fontFamily: families.sansMedium, fontSize: 14, lineHeight: 20 },
  /** Назва дизайну (.name-cards-editor__card-name на мобілці: 18, akzidenz 700 italic, 1) */
  nameCardsName: { fontFamily: families.unboundedBold, fontSize: 18, lineHeight: 23 },
  /** «Обраний» (.name-cards-editor__badge на мобілці: 11/700, uppercase) */
  nameCardsBadge: { fontFamily: families.sansBold, fontSize: 11, lineHeight: 13 },
  /** «Подивитись» (.name-cards-editor__view: 14, akzidenz 700 italic) */
  nameCardsView: { fontFamily: families.sansSemiBoldItalic, fontSize: 14, lineHeight: 17 },
  seatPlanBadge: { fontFamily: families.sansSemiBold, fontSize: 11, lineHeight: 13 },
  /** Назва столу в прев’ю (.seat-table-modal-body-label: 12/700) */
  seatTableLabel: { fontFamily: families.sansBold, fontSize: 12, lineHeight: 15 },
  /** Зайнято/місць у прев’ю (.seat-table-modal-body-count: 11/500) */
  seatTableCount: { fontFamily: families.sansMedium, fontSize: 11, lineHeight: 13 },
  /** Ініціали крісла в прев’ю (.seat-table-modal-chip на мобілці: 11/700) */
  seatTableChip: { fontFamily: families.sansBold, fontSize: 11, lineHeight: 13 },
  /** Ім’я біля крісла в прев’ю (.seat-table-modal-name на мобілці: 13/500, 1.2) */
  seatTableName: { fontFamily: families.sansMedium, fontSize: 13, lineHeight: 16 },
  /** Заголовок «Додати … стіл» (.seat-add-table-modal h2 на мобілці: Akzidenz 700 italic 28) */
  seatSheetTitle: { fontFamily: families.sansSemiBoldItalic, fontSize: 20, lineHeight: 24 },
  /** Ім’я в шторці гостя (.seat-pop--sheet .seat-pop-name: 16/700) */
  seatPopName: { fontFamily: families.sansBold, fontSize: 16, lineHeight: 20 },
  /** Група й стіл під іменем (.seat-pop-meta: 11 italic) */
  seatPopMeta: { fontFamily: families.unboundedRegular, fontSize: 11, lineHeight: 14 },
  /** Заголовок кроку редактора сайту (.we-catalog__title, .we-blocks__title, .we-settings__title: 20/700, 1.5) */
  editorTitle: { fontFamily: families.sansBold, fontSize: 20, lineHeight: 30 },
  /** «Опубліковано» (.we-settings__live-title: 22/600, line-height 1) */
  editorLiveTitle: { fontFamily: families.sansSemiBold, fontSize: 22, lineHeight: 26 },
  /** Спільний план дня: «План весільного дня» (.cabinet-day-plan-shared-eyebrow: 12, uppercase, 0.14em) */
  sharedEyebrow: { fontFamily: families.sansRegular, fontSize: 12, lineHeight: 16, letterSpacing: 1.68 },
  /** Запрошення до плану дня: «Запрошення до плану дня» (text-xs, 600, uppercase, 0.14em) */
  inviteEyebrow: { fontFamily: families.sansSemiBold, fontSize: 12, lineHeight: 16, letterSpacing: 1.68 },
  /** Імена пари на спільному плані (.cabinet-day-plan-shared-head h1: 32/600, 1.15) */
  sharedTitle: { fontFamily: families.sansSemiBold, fontSize: 32, lineHeight: 37 },
  /** Імена пари в запрошенні до плану дня (font-display text-3xl: 30/36) */
  inviteTitle: { fontFamily: families.unboundedRegular, fontSize: 30, lineHeight: 37 },
  /** Дата весілля над планом (.cabinet-day-plan-date: 18/700 italic, line-height 1) */
  dayPlanDate: { fontFamily: families.sansBoldItalic, fontSize: 18, lineHeight: 20 },
} as const satisfies Record<string, Variant>;

export type TypographyVariant = keyof typeof typography;

const FIXED: TypographyVariant[] = [
  "navLabel",
  "navLabelInactive",
  "avatar",
  "notifLetter",
  "bellBadge",
  "badge",
  "siteBadge",
  "seatPlanInitials",
  "seatPlanBadge",
  "nameCardsBadge",
  // Таби й кнопки шапки розсадки ділять один рядок
  "seatPlanTab",
  "seatPlanTabActive",
  "seatPlanButton",
];
const CHROME: TypographyVariant[] = [
  "chip",
  "tag",
  "rowStatus",
  "segment",
  "segmentS",
  "buttonS",
  "buttonM",
  "buttonL",
  "notifButton",
  "seatPlanChip",
  "seatPlanControl",
  "seatTableChip",
];

/** Межа масштабу системного шрифту для варіанта (`maxFontSizeMultiplier` у `ui/text.tsx`). */
export function maxFontScaleOf(variant: TypographyVariant) {
  if (FIXED.includes(variant)) return fontScale.fixed;
  if (CHROME.includes(variant)) return fontScale.chrome;
  if (variant === "input") return fontScale.input;
  return (typography[variant].fontSize ?? 0) >= fontScale.displayFrom ? fontScale.display : fontScale.text;
}
