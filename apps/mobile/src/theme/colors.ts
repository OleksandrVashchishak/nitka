// Кольори з вебу (крок 1.1). Назви дзеркалять веб, щоб легко звіряти.
// Бренд — apps/web/src/styles/globals.scss (:root), кабінет — cabinet/*.scss і ui/*.scss.
export const brand = {
  ink: "#1a1a1a", // --ink
  inkSoft: "#5a534c", // --ink-soft
  mist: "#ede6d8", // --mist
  paper: "#f2e8d5", // --paper / --cream
  wine: "#61040f", // --wine, головна кнопка
  sage: "#580516", // --sage
  sageDeep: "#410310", // --sage-deep
  lime: "#f0febb", // --lime / --cab-lime
  olive: "#c4cc8e", // --olive / --leaf
  lavender: "#b8b4d8", // --lavender
  blaze: "#ff4200", // --blaze, посилання «Забули пароль?»
  gold: "#e4c39a", // --gold
} as const;

export const cabinet = {
  background: "#f3f3f3", // фон кабінету на мобілці (.cabinet-mobile-sticky)
  screenGlow: "#ffe2dc", // рожеве сяйво вгорі екранів (Figma: Ellipse 2, #FFE2DC → #F3F3F3, 82%)
  surface: "#ffffff", // картки, шторки, поля
  surfaceMuted: "#f7f5ef", // ghost-кнопка в стані press
  text: "#1a1a1a",
  textStrong: "#1b1b19",
  textMuted: "#7f8791", // лічильники, другорядний текст
  textSubtle: "#7f7e7c", // підписи карток, час
  textFaint: "#838383", // порожні стани
  line: "#ebe5d4", // рамки полів і ghost-кнопок
  lineNeutral: "#ececec", // роздільники в шторках
  lineStrong: "rgba(26, 26, 26, 0.25)",
  error: "#e11d48",
  link: "#0088ff", // --cab-link
  progress: "#61040f", // --cab-progress
  wineHover: "#4a030c",
  winePressed: "#3a0209",
  limePressed: "#d9eb8a",
  limeSoft: "#f7fedd", // лайм наполовину світліший: фон рядка гостя, який прийде
  overlay: "rgba(26, 26, 26, 0.35)", // фон під шторкою
  shadow: "#000000",
  black: "#000000", // .fata-button--black, рамка ghost
  blackPressed: "#111111",
  inkPressed: "#0a0a0a", // .fata-button--ink:active
  limeHover: "#e5f5a3",
  accentPressed: "#cc3400", // .fata-button--accent:active
  hint: "rgba(26, 26, 26, 0.45)", // .fata-text-input__hint
  divider: "#e4e4e4", // лінії біля «або» (.login-or)
  toastError: "#ef4444", // bg-red-500 у toast-viewport
  pressOverlay: "rgba(26, 26, 26, 0.08)", // ghost:active
  navInactive: "#938c8c", // .cabinet-bottom-nav-item
  navBorder: "rgba(0, 0, 0, 0.06)", // border-top нижнього меню
  moreBackground: "#f4f4f4", // .cabinet-more-menu-panel
  moreBackdrop: "rgba(26, 26, 26, 0.18)", // .cabinet-more-menu-backdrop
  icon: "#292d32", // .cabinet-back-button
  statusYes: "#3d8b40", // .cabinet-guest-status.is-yes
  statusNo: "#d32f2f", // .is-no
  statusPending: "#e67a00", // .is-maybe / .is-pending
  chipBorder: "#d2d2d2", // .cabinet-tasks-chip
  fieldFill: "#f4f4f4", // поля форм: м'яка заливка без рамки
  fieldBorderOnGrey: "#e2e2e2", // рамка білого поля на сірій плашці
  fieldFillDisabled: "#f9f9f9",
  fieldTextDisabled: "#c2c2c2",
  fieldErrorFill: "#fff5f6",
  glassField: "rgba(255, 255, 255, 0.67)", // поля фільтрів на рожевому градієнті
  glassFieldBorder: "rgba(255, 255, 255, 0.9)",
  searchScreen: "#f2f2f2", // .cabinet-search-screen
  searchButton: "rgba(255, 255, 255, 0.67)", // .cabinet-search-button
  searchPlaceholder: "#9aa3ad",
  emptyBorder: "#ebebeb", // .cabinet-search-empty
  inviteBox: "#f6f6f6", // .cabinet-guests-invite-box
  danger: "#d32f2f", // небезпечні дії в меню (як статус «Відмова»)
  cream: "#fffdf7", // фон онбордингу (register-form), невибрані чіпи
  stepInactive: "#cfcfcf", // неактивний крок у степері реєстрації
  errorBox: "#fef2f2", // bg-red-50: блок помилки у формі реєстрації
  errorBoxText: "#b91c1c", // text-red-700
  errorBoxBorder: "#fecaca", // .partner-invite-page__error (border red-200)
  inviteText: "rgba(26, 26, 26, 0.7)", // text-ink/70 на сторінці запрошення до плану дня
  inviteHint: "rgba(26, 26, 26, 0.6)", // text-ink/60
  dayPlanSharedBg: "#fffaf8", // .cabinet-day-plan-shared
  dayPlanSharedEyebrow: "#6f8f7c", // .cabinet-day-plan-shared-eyebrow
  suggestBorder: "#d5dbd6", // список міст (city-autocomplete.tsx: BORDER)
  suggestPressed: "#e8ebe8", // активний пункт списку міст (HOVER_BG)
  postCard: "rgba(255, 255, 255, 0.18)", // .cabinet-post-card (#ffffff2e)
  postCardShadow: "0px 2px 28.5px 0px rgba(0, 0, 0, 0.06)", // box-shadow .cabinet-post-card
  cardShadow: "0px 2px 25px 0px rgba(0, 0, 0, 0.08)", // картки Огляду (.cabinet-stat.is-light, -side-progress…)
  bannerShadow: "0px 4px 25px 0px rgba(0, 0, 0, 0.08)", // .partner-invite-banner на мобілці
  // Огляд за Figma mobile-dashboard (drop-shadow 12.5 замість 25 у вебі)
  readinessShadow: "0px 2px 12.5px 0px rgba(0, 0, 0, 0.08)", // картка готовності
  liftShadow: "0px 4px 12.5px 0px rgba(0, 0, 0, 0.08)", // банер запрошення, стартові задачі, темна кнопка після весілля
  guestsCardShadow: "0px 2px 8px 0px rgba(0, 0, 0, 0.06)", // картка «Гості»
  progressTrack: "rgba(255, 255, 255, 0.18)", // .cabinet-side-progress-bar
  customDesignTile: "#fafafa", // Figma mobile-editor-design-custom-order: плашки переваг
  customDesignEyebrow: "#fff0ea", // бейдж «Індивідуальний дизайн»
  customDesignShadow: "0px 8px 24px 0px rgba(0, 0, 0, 0.05)", // картка заявки
  collageShadow: "0px 4.8px 11.2px 0px rgba(0, 0, 0, 0.12)", // мініатюри в колажі заявки
  photoBackground: "#ececec", // .cabinet-photo, поки фото вантажиться
  avatarOther: "#c4b5a0", // .responsible-avatar.is-other
  avatarNone: "#d0d0d0", // .responsible-avatar.is-none
  taskDone: "#a7a7a7", // .cabinet-task-row.is-done: назва й дата
  taskRowBorder: "#f0f0f0", // .cabinet-task-row: border-bottom
  // .cabinet-task-tag.is-<tone>: фон / текст
  tagLilac: "#f4f5ff",
  tagLilacText: "#252525",
  tagBlue: "#e8eef7",
  tagBlueText: "#3f5878",
  tagOrange: "#fbf0e8",
  tagOrangeText: "#8a4f22",
  tagGray: "#f3f3f3",
  tagGrayText: "#666666",
  // Розумне планування (.smart-plan-* у cabinet.scss)
  planStepIdle: "#e8e8e8", // .smart-plan-step-dot
  planStepLabel: "#a0a0a0", // .smart-plan-step-label
  planStepLine: "#d4d4d4", // .smart-plan-step-line
  planOption: "#5a5a5a", // .smart-plan-option (не обрано)
  planDivider: "#efefef", // .smart-plan-option-list--gap, border-top рядка плану
  planIcon: "#7a7072", // .smart-plan-chevron, .smart-plan-trash
  planUrgent: "#fff0e0", // «Якомога скоріше»: помаранчевий фон
  planUrgentText: "#d9600a", // «Якомога скоріше»: помаранчевий текст
  planCardShadow: "0px 4px 20px 0px rgba(0, 0, 0, 0.04)", // .smart-plan-card (#0000000a)
  // Завдання (couple-checklist-page.tsx)
  bannerText: "#4a4a4a", // .cabinet-smart-banner p
  // Сповіщення (styles/cabinet/notifications.scss, Figma «Notifications (new)»)
  notifUnread: "#fcfef4", // фон непрочитаного
  notifLine: "#f0efea", // роздільники
  notifMuted: "#7a7a7a", // час, групи, порожній стан
  notifPressed: "#f7f7f5", // hover у вебі
  notifSkeleton: "#f0efea",
  leadPartner: "#b9b9ff", // коло з літерою партнера
  leadMuted: "#ededed", // партнер неактивний
  leadOverdue: "#ffe8e0",
  leadGuests: "#d5e1b2", // гості, розсадка, виконано
  leadSoft: "#f5f1e8", // сайт, план дня, підказка
  // Бюджет (.cabinet-budget-*, .responsible-avatar)
  budgetCategory: "#f5f5ff", // тег категорії витрати
  budgetPlanned: "#d8d8d8", // рамка статусу «Заплановано»
  budgetWarning: "#e05c4a", // .cabinet-budget-duplicate-warning
  avatarParentsOwner: "#c45b4a", // .is-parents_owner
  avatarParentsPartner: "#d4a017", // .is-parents_partner
  vendorBadge: "#f0f0f0", // .cabinet-vendors-badge: не заброньовано
  // План дня (.cabinet-day-plan-*)
  dayPlanLine: "#d9d9d9", // .cabinet-day-plan-timeline::before
  dayPlanGrip: "#b0a9a5", // .cabinet-day-plan-drag-handle
  dayPlanDrop: "#d5cece", // пунктир на місці перетягуваної картки
  // Дошка натхнення (styles/cabinet/inspiration.scss)
  inspirationPlaceholder: "#b0b0b0", // .cabinet-inspiration-upload
  inspirationMuted: "#8a8a8a", // кількість фото, порожня дошка
  inspirationAction: "#5b5252", // .cabinet-inspiration-viewer-action
  dropzone: "#fafafa", // .cabinet-inspiration-dropzone
  dropzonePressed: "#f5f5f5", // dropzone:active, рядок вибраного фото
  viewerBackground: "#000000", // переглядач фото на весь екран
  viewerControl: "rgba(255, 255, 255, 0.16)", // кнопки поверх фото
  viewerText: "#ffffff",
  // Підтримка й Відгуки (styles/cabinet/support.scss, feedback.scss)
  supportError: "#c45b4a", // .cabinet-support-error
  // Налаштування (styles/cabinet/settings.scss)
  settingsRow: "#f9f9f9", // .cabinet-settings-export-row, -notif-row, -session-row
  settingsGlow: "#ffb4a0", // .cabinet-settings-side.is-hub::before: rgb(255 180 160 / 0.35) → 0
  settingsPartnerRow: "#f3f3f3", // .cabinet-settings-partner-row
  settingsBadgeOk: "#e8f8d8", // .cabinet-settings-partner-badge--ok: фон
  settingsBadgeOkText: "#3a7a1f", // і текст
  settingsDelete: "#c62828", // .cabinet-settings-partner-delete
  settingsDanger: "#fff5f5", // .cabinet-settings-danger, кнопка «Видалити акаунт»
  settingsDangerPressed: "#ffecec", // кнопка «Видалити акаунт» :hover
  // Розсадка: візард (styles/seating/wizard.scss, .seat-wiz-* ≤640px)
  seatMuted: "#8c8582", // --seat-wiz-muted: неактивний крок, підводки карток
  seatStepLine: "#eae5e0", // .seat-wiz-step-line і рамка неактивної крапки на мобілці
  seatStepLineOn: "#1e1819", // лінія до активного / пройденого кроку
  seatStepDone: "#252525", // .seat-wiz-step.is-done .seat-wiz-step-dot
  seatLimeDot: "#f0fcba", // --seat-wiz-lime-dot: активний крок, «Додати групу»
  seatFormatIcon: "#f5f5f2", // .seat-wiz-format-icon: фон
  seatFormatInk: "#808080", // .seat-wiz-format-icon: лінії (обраний — wine)
  seatGuestRow: "#f5f5f5", // .seat-wiz-guest-row
  seatLinked: "#c9cbe3", // смуга ланцюжка зліва
  seatKids: "#f0a8e4", // .seat-wiz-assign.is-kids
  seatGlow: "#ffe2dc", // фон візарда на мобілці: radial-gradient rgb(255 226 220 / 0.82)
  seatRsvpYes: "#4caf7a", // RsvpYesIcon у меню гостя
  seatRsvpPending: "#c47a3a", // ClockIcon у меню гостя
  // Розсадка: план (styles/seating/plan.scss, .seat-plan-* ≤767px)
  seatPlanTabLine: "rgba(26, 26, 26, 0.05)", // .seat-plan-mobile-tabs: лінія під табами
  seatPlanTabTrack: "rgba(26, 26, 26, 0.06)", // мобілка: доріжка сегментованих табів плану
  seatPlanChipBorder: "#d0d0d0", // .seat-plan-active-chip
  seatPlanTableLine: "#d8d8d8", // .seat-plan-tables-item: роздільник
  seatPlanCount: "#737373", // .seat-plan-tables-item-count
  seatPlanTableStroke: "#cfcfcf", // .seat-plan-table-body: рамка столу
  seatPlanSwitchOn: "#3ecf6a", // .seat-plan-switch увімкнено; крапка авто-збереження
  seatPlanSwitchOff: "#bababa", // .seat-plan-switch на карті
  seatPlanError: "#c62828", // .seat-plan-autosave.is-error
  seatPlanErrorDot: "#e53935", // крапка «Не збережено»
  seatPlanSeated: "#3ea635", // SeatedStatusIcon у списку гостей
  seatPlanPending: "#edaf44", // PendingStatusIcon у списку гостей
  seatPlanPanelShadow: "rgba(0, 0, 0, 0.05)", // .seat-plan-map-groups: тінь панелі груп
  seatPlanDrop: "#0088ff", // .is-drop-target: рамка місця / стола під гостем
  seatPlanDropFill: "#eef6ff", // .seat-plan-seat.is-drop-target: фон місця
  seatPlanDropGlow: "rgba(0, 136, 255, 0.22)", // .is-drop-target: ореол порожнього місця
  seatPlanDropGlowTaken: "rgba(0, 136, 255, 0.35)", // .is-drop-target:not(.is-empty)
  seatPlanEmptyDragging: "#90caf9", // .is-guest-dragging: рамка порожніх місць
  seatPlanChevron: "#ababab", // ChevronRightIcon у табі «Столи»
  seatPlanPreview: "#f3f3f3", // .seat-table-modal-preview: фон прев’ю столу
  seatPlanSeatDash: "#bdbdbd", // .seat-table-modal-seat.is-empty: пунктир порожнього крісла
  seatPlanActionLine: "#ebebeb", // .seat-table-modal-col button: роздільник дій
  seatPlanPopLine: "#e9e9e9", // .seat-pop-head / .seat-pop-actions: роздільники шторки гостя
  nameCardsBack: "#f4f4f5", // .name-cards-editor__back
  nameCardsLead: "#71717a", // .name-cards-editor__lead на мобілці
  nameCardsCard: "#fafafa", // .name-cards-editor__card на мобілці
  nameCardsCardLine: "#eaeaea", // .name-cards-editor__card: рамка
  nameCardsName: "#18181b", // .name-cards-editor__card-name, __view
  // Редактор сайту (styles/website/editor)
  editorLine: "#eaeaea", // .we-blocks__block
  editorInset: "#f9fafb", // .we-blocks__body
  editorToggleOn: "#34c759", // .we-toggle (увімкнено)
  editorTrash: "#fff5f2", // .we-trash
  editorBack: "#5c1a1a", // .we-settings__back
  editorLiveDivider: "rgba(26, 26, 26, 0.12)", // .we-settings__live-divider
  editorMuted: "#71717a", // .we-settings__copy
} as const;

export const colors = { ...brand, cabinet } as const;
