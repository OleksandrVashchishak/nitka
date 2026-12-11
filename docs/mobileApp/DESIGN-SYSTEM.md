# Дизайн-система і мобільне відчуття — `apps/mobile`

Як перенести дизайн вебу в апку і що робить її «справжньою мобільною». Значення токенів заповнюються на кроці 1.1 з SCSS вебу, без вигаданих чисел.

## 1. Звідки брати значення

| Що | Джерело у вебі | Куди в мобілці |
|---|---|---|
| Кольори бренду | `apps/web/src/styles/globals.scss` (`--ink`, `--ink-soft`, `--paper`, `--mist`, `--wine`, `--sage`, `--lime`, `--olive`, `--gold`, `--blaze`, `--line`…) | `src/theme/colors.ts` |
| Кольори кабінету | `apps/web/src/styles/cabinet/cabinet.scss` (`--cab-*`) і SCSS доменів (`guests.scss`, `settings.scss`…) | `src/theme/colors.ts` (група `cabinet`) |
| Типографіка | мобільні значення (`@media (max-width: 768px)`) у SCSS кабінету та `styles/ui/*` | `src/theme/typography.ts` — набір варіантів (`title`, `heading`, `body`, `caption`, `button`…) |
| Шрифти | `apps/web/src/lib/fonts.ts`, `apps/web/src/fonts/` | `assets/fonts/` + `expo-font` |
| Відступи, радіуси | SCSS кабінету та `styles/ui/*` | `src/theme/spacing.ts`, `radii.ts` |
| Примітиви форм | `apps/web/src/components/ui/*` + `styles/ui/*.scss` | `src/ui/*` |
| Анімації | `apps/web/src/styles/ui/_motion.scss`, `docs/motion-plan.md` | `src/theme/motion.ts` |
| Іконки | `apps/web/src/components/icon-*.tsx`, `*-icons.tsx` | `src/icons/` |

Правила перенесення:
- **px з вебу = pt у RN, 1:1** (дизайн адаптиву під 375 — це і є дизайн апки).
- Кольори з прозорістю (`rgba`) переносимо як є.
- Назви токенів дзеркалять веб (`ink`, `paper`, `wine`…), щоб їх легко звіряти.
- Однакове число, що повторюється в SCSS, стає одним токеном. Унікальне значення одного компонента лишається в його стилях, але через іменовану константу.

## 2. Шрифти

Стан після кроку 1.1 (`src/theme/typography.ts`):

- `--font-sans` = **Montserrat** (self-hosted у вебі, OFL). В апці — `@expo-google-fonts/montserrat`, накреслення 400, 500, 600, 700 і курсив 400/500/700 (вантажаться в `src/app/_layout.tsx` під splash).
- `--font-akzidenz` / `--font-display` = **Akzidenz Grotesk Pro**: заголовки сторінок і шторок (Bold Italic), кнопки (Medium Italic), великі цифри (Extended). У репо лише `woff2` для вебу, RN потрібні ttf/otf. **Ліцензія на вбудовування в апку не з'ясована** (відкрите питання в `PLAN.md`), тому поки на місці Akzidenz стоїть Montserrat того ж накреслення. Коли буде рішення — поміняти тільки `families.akzidenz*` у `typography.ts` і додати файли в `assets/fonts/`.
- Cormorant (`--font-script`): з кроку 2.2a — `@expo-google-fonts/cormorant-garamond`, лише 600 italic (`families.scriptSemiBoldItalic`, варіант `script`). MAK не переносимо, доки не знадобиться.
- В RN кожне накреслення — окрема `fontFamily` (`Montserrat_700Bold_Italic`, а не `fontWeight`). Мапа — `families` у `typography.ts`. Текст рендеримо тільки через `src/ui/text.tsx` (`variant` + `color`).

## 3. Motion-токени

Переносимо `_motion.scss` 1:1:

| Веб | Значення | Мобілка (`motion.ts`) |
|---|---|---|
| `--motion-duration-fast` | 120 мс | `duration.fast` |
| `--motion-duration-base` | 180 мс | `duration.base` |
| `--motion-duration-slow` | 240 мс | `duration.slow` |
| `--motion-duration-exit` | 140 мс | `duration.exit` |
| `--motion-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | `easing.standard = Easing.bezier(0.2, 0, 0, 1)` |
| `--motion-ease-enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | `easing.enter` |
| `--motion-ease-exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | `easing.exit` |
| `--motion-shift` / `-sm` | 6 / 4 px | `shift.base` / `shift.sm` |
| `--motion-scale` | 0.97 | `scale.press` |
| `--motion-stagger` | 24 мс | `stagger` (до 8 елементів) |
| `use-animated-progress.ts`, `.cabinet-side-progress-bar span` | 900 мс, `cubic-bezier(0.22, 1, 0.36, 1)` | `duration.progress`, `easing.progress` (поза `_motion.scss`, 2.2b) |
| `.cabinet-photo__slide` | 800 мс `ease` | `duration.crossfade`, `easing.ease` (поза `_motion.scss`, 2.2b) |

Додатково для мобілки (у вебі немає): **пружини**. Правило: усе, що **рухається чи масштабується** (translate, scale, rotate), — `withSpring`; **прозорість і колір** — `withTiming` з кривими вище. Пружину можна перервати на півдорозі без ривка, бо вона підхоплює швидкість. Задаються тривалістю й `dampingRatio` (Reanimated 4):

| Токен | Значення | Де |
|---|---|---|
| `duration.pressIn` | 90 мс, `easing.standard` | відгук під пальцем у `Pressable` (швидше за все інше — дотик відчувається одразу) |
| `spring.press` | 260 мс, `dampingRatio` 1 (без відскоку) | натискання й відпускання (scale кнопок, опцій), поворот шеврона |
| `spring.settle` | 380 мс, `dampingRatio` 1 | доїхати на місце: свайп тоста/фото назад, зум фото й плану, перетягування подій, зсув кроку візарда |
| `spring.pop` | 420 мс, `dampingRatio` 0.72 (~4% відскоку) | поява галочки й точки радіо (`markIn` / `markOut`), повзунок `Toggle` |

**Шторки** (`sheet` у `motion.ts`): gorhom будь-який конфіг з `duration` грає як withTiming, тож пружина шторки — фізикою (`stiffness` 247, `damping` 31.4, відгук ~0.4 с, без відскоку); вона підхоплює швидкість свайпу. Закриття батьком («Скасувати», ✕, після збереження) — `sheet.exit` (`duration.slow` + `easing.exit`); тап по фону — тією ж пружиною (gorhom не приймає конфіг для цього тапу). Фон затемнюється синхронно з позицією шторки. Haptic на висотах не потрібен: у шторок одна висота.

**Переходи екранів:** нативний slide стека iOS лишаємо, свайп назад працює всюди (вимкнений лише на перегляді фото, де свій жест закриття). Важкий вміст — WebView (`SiteWeb`, мініатюри іменних карток) і полотно Skia розсадки — монтується після того, як екран доїхав (`useTransitionDone`: стек кабінету позначає `transitionEnd`, запас 550 мс); полотно з'являється fade-ом `duration.slow`.

**Завантаження:** на Огляді, Завданнях, Гостях, Бюджеті, Підрядниках, Плані дня, Дошках натхнення, Сайті, Налаштуваннях і Розумному плануванні замість крутилки — `ScreenSkeleton` (`src/ui/skeleton.tsx`): силуети вмісту (`list` / `cards` / `rows` — лише рядки під наявною шапкою) з однією тихою пульсацією прозорості (0.55↔1, 900 мс, без неї з Reduce Motion), з'являється через 150 мс, щоб швидке завантаження не блимало. Stagger появи списку (`useEntryStagger`) грає лише коли дані прийшли з мережі після відкриття екрана; з кешу список показується одразу.

**Списки:** коли рядок додали, видалили, виконали чи список пересортували/відфільтрували, рядки плавно з'їжджають на нові місця (`useListLayoutAnimation`): FlashList перевикористовує комірки, тож замість Reanimated-переходів — системний `LayoutAnimation` + `prepareForLayoutAnimationRender` (новий проявляється, видалений тане за `duration.exit`, решта — пружиною без відскоку за `duration.slow`). Перша поява й повне спорожнення списку не анімуються; з Reduce Motion — без руху. Завдання, Гості, Бюджет, Підрядники.

**Числа:** `AnimatedNumber` (`src/ui/animated-number.tsx`) — сума чи лічильник докручується до нового значення за `duration.progress` з `easing.progress`, моноширинні цифри; на першому показі — одразу кінцеве значення, анімується лише зміна. Бюджет (три підсумки), Підрядники (три лічильники), Огляд («Витрат», «Гостей внесено»). Відсоток і смуга готовності вже набігають (`ReadinessCard`).

**Перше відкриття Огляду** за запуск апки (`overview-intro.tsx`): привітання й блоки підтягуються знизу один за одним — зсув 20 px, крок 60 мс, лише перші 7, fade 420 мс + пружина 600 мс без відскоку; на холодному старті хвиля стартує через 350 мс, щоб не відігратись під сплешем. Далі (повернення на таб, оновлення, новий блок) Огляд просто на місці; дотик не блокується; з Reduce Motion — лише fade.

**Таби:** зміна табу — crossfade `duration.base` з `easing.standard` (`TAB_FADE` у `(tabs)/_layout.tsx`); колір іконки перетікає за `duration.fast`, нова активна іконка робить «вдих» 1.08 → `spring.settle`; повторний тап по активному табу прокручує екран нагору (`tabPress` + `useScrollToTop`). Haptic на табах немає, як у системних табах iOS.

Відскок (`pop`) — лише на дрібних позначках; великі площини (шторки, екрани, картки) не пружинять. З Reduce Motion `markIn` грає звичайний fade, а пружини руху Reanimated вимикає сам (`ReduceMotion.System`).

`@/theme` не реекспортує `motion` (він тягне Reanimated, а в Jest його нативної частини немає): імпорт — `@/theme/motion`.

Готові патерни (аналоги вебу):

| Веб | Мобілка |
|---|---|
| `.motion-rise` (поява блоку) | `entering={FadeInDown}` з токенами |
| `.motion-fade` | `FadeIn` |
| `.motion-pop` (модалка) | шторка / `ZoomIn` з `scale.press` |
| `.motion-step` (кроки візарда) | `SlideInRight` на `shift.base * 2` + fade |
| `useStaggerOnce` | stagger першої появи списку, хук `useStaggerOnce` у `src/hooks` |
| `.cabinet-main > *` fade сторінки | нативний перехід stack (системний) |

## 4. Мобільне відчуття — що робимо інакше, ніж у вебі

Це **обов'язкові** патерни. Вони замінюють веб-аналоги навіть там, де веб виглядає інакше.

| У вебі | В апці |
|---|---|
| `CabinetOverlay` (модалка/дровер) | `Sheet` — bottom sheet, закривається свайпом вниз і тапом по фону |
| Меню «Ще» (оверлей) | шторка з пунктами, перехід у native stack |
| `Select` (список) | шторка зі списком варіантів, обраний — з галочкою |
| Інпут дати | нативний пікер у шторці |
| Контекстне меню (`cabinet-context-menu`) | шторка дій `ActionSheet` — однаково по всій апці (рішення кроку 1.6) |
| Підтвердження видалення (модалка) | `ConfirmSheet` |
| Кнопка «оновити» / перезавантаження | pull-to-refresh на всіх списках |
| Перехід сторінки (fade) | native stack: свайп назад на iOS, «Назад» на Android |
| Дії над рядком (кнопки/меню) | свайп по рядку + ті самі дії в меню (дублювати, не замінювати) |
| Hover-стани | press-стан: `scale.press` + легке затемнення |
| Тост (`toast-viewport`) | тост зверху під безпечною зоною, закривається свайпом |
| `<input type=file>` | `expo-image-picker` (камера/галерея) |
| Посилання «поділитися» | нативний share sheet |

### Висота кнопок

Висоту обираємо за роллю кнопки, а не під конкретний екран (значення — `SIZES` у `src/ui/button.tsx`).

| `size` | Висота | Де |
| --- | --- | --- |
| `m` | 46 | головна дія в картці, банері чи порожньому стані: «Додати гостей», «Запросити…», «Розпочати розумне планування» |
| `l` | 56 | дія екрана або шторки: збереження форми, «Скасувати» внизу, закріплений футер |
| `s` | 36 | другорядна дія всередині рядка чи поля: завантажити фото, «Додати» біля списку |
| `xl` | 56 | лише завершення онбордингу (ширші відступи) |

Кнопки поруч в одному блоці мають однаковий `size`. Нову кнопку без `size` не додаємо: за замовчуванням стоїть `l`, і в картці це помилка.

## 5. Haptics (тактильний відгук)

Не частіше, ніж треба. Мапа:

| Подія | Haptic |
|---|---|
| Перемикач, чекбокс, вибір у шторці | `selection` |
| Успішне збереження / створення | `notificationSuccess` |
| Помилка валідації / сервера | `notificationError` |
| Початок перетягування, довгий тап | `impactMedium` |
| Свайп по рядку дійшов до порогу дії | `impactLight` |
| Видалення підтверджено | `notificationWarning` |

Звичайні тапи по кнопках і навігація haptic не мають.

Сповіщення (`success` / `error` / `warning`) не дублюються: другий виклик протягом 300 мс ігнорується (помилку інколи ловлять і хук мутації, і екран). `selection` і удари — без обмежень.

## 6. Каталог компонентів

Заповнюється по ходу розробки: компонент → веб-аналог → де використовується. Перш ніж створювати новий компонент, шукати тут.

| Компонент (`src/ui` / `src/components`) | Веб-аналог | Крок | Примітки |
|---|---|---|---|
| `src/ui/text.tsx` `Text` | текст з `font-family`/`font-size` у SCSS | 1.1 | `variant` з `typography.ts`, `color` з токенів; сирий `Text` з RN не використовуємо |
| `src/icons/cabinet-nav-icon.tsx` `CabinetNavIcon` | `components/cabinet-nav-icons.tsx` | 1.1 | 13 іконок табів і «Ще», `color`/`size`; шляхи згенеровані з веб-файлу |
| `src/ui/button.tsx` `Button` | `components/ui/button.tsx` | 1.3 | `size` s/m/l/xl, `tone` як у вебі, `fullWidth`, `loading`/`loadingText`, `icon`; press: `scale.press` + темніший фон замість hover/хвилі |
| `src/ui/text-input.tsx` `TextInput` | `components/ui/text-input.tsx` | 1.3 | `label`, `size`, `shape`, `endAdornment`, `hint` + усі props RN TextInput; ref — `TextInputInstance` |
| `src/ui/field.tsx` `Field` | `components/ui/field.tsx` | 1.3 | підпис + слот + підказка |
| `src/ui/toast.tsx` `ToastViewport` | `components/toast-viewport.tsx` | 1.3 | зверху під safe area, свайп угору / ✕ / 4,2 с; стан — спільний `@/lib/toast` |
| `src/icons/brand-logo.tsx` `BrandLogo` | `components/brand-logo.tsx` (dark) | 1.3 | згенеровано з `public/landing/logo-dark.svg` |
| `src/icons/auth-icons.tsx` | іконки з `login-form.tsx` | 1.3 | `EyeIcon`, `EyeOffIcon`, `GoogleIcon` |
| `src/ui/sheet.tsx` `Sheet` | `CabinetOverlay` / дровери / меню «Ще» | 1.4 | `@gorhom/bottom-sheet`, висота за вмістом, свайп вниз / фон / Android «Назад»; кожне відкриття — новий екземпляр (див. коментар у файлі) |
| `src/components/cabinet/cabinet-tab-bar.tsx` | `cabinet-bottom-nav.tsx` | 1.4 | 4 таби + «Ще»; пункти — `cabinet-nav.ts` |
| `src/components/cabinet/more-sheet.tsx` | `cabinet-more-menu.tsx` | 1.4 | шторка «Ще», пункт → native stack |
| `src/components/cabinet/page-header.tsx` | `cabinet-page-header.tsx`, `cabinet-back-title.tsx` | 1.4 | `PageHeader` (заголовок табу + дії), `BackTitle` (назад + заголовок) |
| `src/icons/cabinet-icons.tsx` | `icon-cabinet-back.tsx`, дзвіночок | 1.4 | `BackIcon`, `BellIcon` |
| `src/ui/select.tsx` `Select` | `components/ui/select.tsx` | 1.5 / 1.6 | тригер-чіп (`variant="chip"`) або поле форми l 47px з підписом (`variant="field"`, 1.6) + шторка з варіантами, обраний з галочкою, haptic `selection`; у формі-шторці відкривається поверх неї (`Sheet` зі `stackBehavior="push"`) |
| `src/ui/phone-input.tsx` `PhoneInput` | `components/ui/phone-input.tsx` | 1.6 | маска «+38 (0XX) XXX-XX-XX» зі спільного `phone-mask`, назовні — компактне `+380…` |
| `src/ui/choice-chips.tsx` `ChoiceChips` | `.cabinet-guests-methods`, `.cabinet-guests-age-toggle` | 1.6 | сегментовані чіпи в капсулі, обраний — лаймовий, `scrollable` для довгих наборів, `size="s"` — компактний (вік у рядку +1), haptic `selection` |
| `src/ui/confirm-sheet.tsx` `ConfirmSheet` | `delete-confirm-modal.tsx` | 1.6 | шторка підтвердження, тексти й кнопки як у вебі; testID `confirm-yes` |
| `src/ui/action-sheet.tsx` `ActionSheet` | `cabinet-context-menu.tsx` | 1.6 | **меню рядка по всій апці**: пункти, роздільники, підписи груп, активний пункт з галочкою |
| `src/components/cabinet/swipeable-row.tsx` `SwipeableRow` | — (дії з меню рядка) | 1.6 | `ReanimatedSwipeable`, свайп вліво → кнопки дій, haptic `impactLight` на порозі; дублює пункти `ActionSheet` |
| `src/icons/row-icons.tsx` | `icon-trash.tsx`, `icon-edit.tsx`, `IconAddCircle` | 1.6 | `TrashIcon`, `EditIcon`, `AddCircleIcon` |
| `src/ui/sheet.tsx` `Sheet` `fullHeight` | дровер `CabinetOverlay` на мобілці | 1.6 | режим форми: на всю висоту, прокрутку з клавіатурою веде `KeyboardAwareScrollView` вмісту, закріплені шапка й низ |
| `src/components/guests/guest-form-sheet.tsx` `GuestFormSheet` | форма `CabinetOverlay` у `guests-page.tsx` | 1.6 | ім'я, +1 (дорослий/дитина, посадка дитини), сторона, спосіб запрошення, контакт, статус/RSVP; логіка — `guest-form.ts` (тести), мутації — `use-guest-mutations.ts` |
| `src/ui/radio.tsx` `RadioGroup`, `RadioOption`, `Radio` | `components/ui/radio.tsx` | 2.1 | капсула з позначкою (винний диск + лаймова точка), обрана — лаймова; поява точки на Reanimated, haptic `selection` |
| `src/ui/checkbox.tsx` `Checkbox` | `components/ui/checkbox.tsx` | 2.1 | квадрат 24, обраний — лаймовий з галочкою; з `label` уся строка — зона дотику (як `<label>` у вебі); `accessibilityLabel` — підпис без видимого тексту (2.2c) |
| `src/ui/date-input.tsx` `DateInput` | `<input type="date">` + `TextInput l pill` | 2.1 | поле як TextInput, значення `YYYY-MM-DD`, показ ДД.ММ.РРРР; Android — системний діалог, iOS — календар у `Sheet` + «Готово» (`DECISIONS.md` №9) |
| `src/ui/text-input.tsx` `startAdornment` | `pl-11` + іконка в `register-form.tsx` | 2.1 | іконка зліва в полі (пошук міста) |
| `src/components/auth/auth-shell.tsx` `AuthShell`, `AuthCard`, `AuthDivider`, `AuthBackLink`, `AuthBar`, `AuthPair` | `auth-split-shell.tsx`, `.login-back` | 2.1 | екрани входу в стилі кабінету, а не сайту: сірий фон із сяйвом, лого або стрілка «назад», заголовок `postHeadline`, форма в білій картці, поля з заливкою, головна кнопка `ink`; **кнопки дій екрана — завжди в закріпленому низу `AuthBar`** (їде над клавіатурою): головна на всю ширину або праворуч, «Назад» / «Пропустити» ліворуч (`AuthPair`), у реєстрації «Назад» — стрілка вгорі зліва, «Пропустити» — текст угорі праворуч, унизу одна головна кнопка кроку. Кнопки завжди активні: помилки — під полями (`auth-form.ts`, `FieldError`), фокус на перше невірне поле, помилка сервера — у картці (`AuthFormError`), а не тостом; вхід, «Забули пароль?», новий пароль, «Підтвердіть пошту» |
| `Button` `tone="soft"` | — | 2.1 | другорядна дія в білій картці: заливка як у полів, без рамки (Google на вході й у реєстрації) |
| `src/components/auth/onboarding-ui.tsx` | степер, `Chip`, `CityAutocomplete` у `register-form.tsx` | 2.1 | `OnboardingStepper`, `OnboardingChip`, `CityField` (підказки `filterUaCities` списком під полем + «Ще не знаємо») |
| `src/components/auth/onboarding.ts` | логіка всередині `register-form.tsx` | 2.1 | варіанти, валідація кроків, тіло `upsertWedding`, з якого екрана продовжити (тести) |
| `src/lib/onboarding-store.ts` | `lib/onboarding-draft.ts` (localStorage) | 2.1 | чернетка онбордингу в SecureStore; `active` тримає в онбордингу після створення акаунта (root-guard) |
| `src/screens/overview/overview-screen.tsx` `OverviewScreen` | `couple-dashboard.tsx` | 2.2a | стани лоадер / помилка / порожньо, шапка (лого 130×27 + дзвіночок), pull-to-refresh, вибір вигляду за датою |
| `src/components/overview/post-wedding-overview.tsx` | `couple-post-wedding-overview.tsx` | 2.2a | заголовок `script` (Cormorant), фото, 3 картки підсумків, кнопки ink / lime |
| `src/components/overview/overview.ts` | логіка в `couple-dashboard.tsx`, `couple-post-wedding-overview.tsx`, `couple-overview.tsx` | 2.2a, 2.2b | дні до весілля, імена пари, відмінки, `$`, підсумки; до весілля — витрати, план підрядників, гості, готовність, банер, план дня (тести) |
| `src/components/overview/pre-wedding-overview.tsx` `PreWeddingOverview` | `couple-overview.tsx` | 2.2b | привітання з відліком, банер, готовність, витрати / підрядники / гості (числа по три в ряд або картки-заклики), фото, картка «Гості», «План весільного дня» (порожній / заповнений), сині підкреслені посилання `CardLink` |
| `src/components/overview/readiness-card.tsx` `ReadinessCard` | `.cabinet-side-progress` + `use-animated-progress.ts` | 2.2b | відсоток «набігає», смуга — `translateX` у треку з `overflow: hidden`; Reduce Motion — одразу кінцеве значення |
| `src/components/overview/partner-invite-banner.tsx` `PartnerInviteBanner` | `partner-invite-banner.tsx` | 2.2b | лаймова картка, хрестик, «Запросити» → системне «Поділитися» |
| `src/components/overview/inspiration-carousel.tsx` `InspirationCarousel` | `.cabinet-photo` | 2.2b | фото змінюються кожні 4 с (лише поки екран у фокусі), crossfade; у дереві ≤ 2 картинки; стартові фото з сайту (`siteUrl`) |
| `src/components/overview/use-overview-flag.ts` | `localStorage` у `couple-overview.tsx` | 2.2b | прапорці «банер закрито» / «розумне планування» в сховищі апки |
| `src/icons/overview-icons.tsx` | `icon-sms.tsx`, `public/cabinet/empty/day-plan.svg` | 2.2b | `SmsIcon`, `DayPlanEmptyIcon` |
| `src/components/overview/tasks-panel.tsx` `TasksPanel` | `.cabinet-tasks-panel` у `couple-overview.tsx` | 2.2c | до 7 задач, меню `ActionSheet` з відповідальним, форма, `ConfirmSheet`, «Розпочати розумне планування» / «Переглянути всі завдання» |
| `src/components/overview/task-row.tsx` `TaskRow` | `.cabinet-task-row` (≤480px) | 2.2c | чекбокс, назва, відповідальний, «…»; тег категорії й дата з акцентом |
| `src/components/overview/task-form-sheet.tsx` `TaskFormSheet` | `CabinetOverlay` «Редагувати завдання» | 2.2c | шторка на всю висоту, кнопки стовпчиком |
| `src/components/overview/overview-tasks.ts`, `use-done-linger.ts`, `use-task-mutations.ts` | логіка в `couple-overview.tsx` | 2.2c | «доба на огляді», топ-7, тон дати, відповідальний, тіло PATCH (тести); оптимістичний чекбокс |
| `src/components/overview/card-link.tsx` `CardLink` | `.cabinet-stat-link`, `.cabinet-panel-link` | 2.2b, 2.2c | синє підкреслене посилання: `href` або `onPress` |
| `src/ui/page-loader.tsx` `PageLoader` | `PageLoader` з `ui-loader.tsx` | 1.5 | лого + підпис + системний індикатор |
| `src/components/cabinet/list-controls.tsx` | `cabinet-search.tsx`, `cabinet-mobile-filters-bar.tsx`, `cabinet-filters-sheet.tsx`, `cabinet-filter-group.tsx` | 1.5 | `SearchButton`, `QuickAddButton`, `MobileFiltersBar`, `FiltersSheet` (закріплені шапка й низ), `FilterGroup` |
| `src/components/cabinet/search-screen.tsx` | `CabinetSearchScreen`, `CabinetSearchEmpty` | 1.5 | повноекранний пошук (Modal) |
| `src/components/cabinet/empty-state.tsx` `EmptyState` | `cabinet-empty-state.tsx` | 1.5 | `card` / `soft` |
| `src/components/cabinet/responsible-avatar.tsx` | `responsible-avatar.tsx` | 1.5 | `ResponsibleAvatar`, `ResponsibleAvatarDuo`; тони `other` / `none`, `TaskResponsibleAvatar` (2.2c) |
| `src/components/guests/guest-row.tsx` | `renderGuestRow` у `guests-page.tsx` | 1.5 | статус RSVP, дитина, сторона, меню |
| `src/lib/haptics.ts` | — | 1.5 | мапа haptics з розділу 5 |
| `src/components/app/update-hint.tsx` `UpdateHint` | — (тільки апка) | 0.6 / 1.1 | підказка про нову версію |
| `src/screens/update/update-required-screen.tsx` | — (тільки апка) | 0.6 / 1.1 | блокувальний екран оновлення; кнопка тимчасово своя, до `Button` (1.3) |
| `src/screens/smart-planning/smart-planning-screen.tsx` | оверлей `SmartPlanningWizard` у `couple-checklist-page.tsx` | 2.3 | екран native stack `/smart-planning` (`DECISIONS.md` №11): лоадер, помилка, візард; «назад» — на Завдання |
| `src/components/smart-planning/smart-planning-wizard.tsx` | `smart-planning-wizard.tsx` (≤767px) | 2.3 | 3 кроки, перехід кроку — fade + зсув справа (`.motion-step`), закріплений низ; правила плану — `@/lib/smart-planning` |
| `src/components/smart-planning/plan-ui.tsx` | `.smart-plan-stepper`, `-option`, `-group`, `-card` | 2.3 | `PlanStepper`, `PlanCard`, `PlanOption` (уся строка — чекбокс), `PlanBlock` (чекбокс блоку + шеврон), `PlanResultCard` (кошик) |
| `src/components/smart-planning/plan-check-mark.tsx` `PlanCheckMark` | `components/ui/checkbox.tsx` (`indeterminate`) | 2.3 | лише квадрат чекбокса, з рискою часткового вибору; кандидат у `src/ui/checkbox.tsx` після погодження |
| `src/components/smart-planning/smart-plan.ts`, `use-smart-plan-submit.ts` | логіка в `smart-planning-wizard.tsx`, `onSmartPlanComplete` | 2.3 | блоки кроку 2, дати, тіло запиту, стартова задача (тести); збереження в кеш весілля + прапорці |
| `src/icons/smart-plan-icons.tsx` | іконки з `smart-planning-wizard.tsx` | 2.3 | `PlanBackIcon`, `PlanChevronIcon`, `PlanTrashIcon`, `PlanStepDoneIcon` |
| `src/screens/checklist/checklist-screen.tsx`, `checklist-tab-screen.tsx` | `couple-checklist-page.tsx` (≤767px) | 2.4 | список Завдань: фільтри, сортування, пошук, банери; форма, меню, видалення |
| `src/components/checklist/checklist.ts` | логіка в `couple-checklist-page.tsx` | 2.4 | рядки, лічильники, фільтри, сортування з «виконані на вході — внизу», тіла POST / PATCH (тести) |
| `src/components/checklist/smart-banner.tsx` `SmartBanner` | `.cabinet-smart-banner` | 2.4 | лаймова картка з хрестиком і кнопкою на всю ширину |
| `src/components/overview/task-menu-items.tsx` `taskMenuItems` | `cabinet-context-menu` + `task-assignee-menu.tsx` | 2.4 | пункти `ActionSheet` задачі для Огляду й Завдань |
| `TaskRow` `testIDPrefix` / `soonDays` / `spaced`, `TaskFormSheet` `title` / `withCategory` | — | 2.4 | рядок і форма задачі на Завданнях |
| `src/ui/select.tsx` `onOpen`, `src/components/cabinet/swipeable-row.tsx` `rowBackground` | — | 2.4 | сумісні пропи: сховати клавіатуру перед шторкою; фон під заокругленим рядком |
| `src/screens/notifications/notifications-screen.tsx` | `notifications-page.tsx` (≤767px) | 2.7 | FlashList з групами, довантаження при скролі, pull-to-refresh, порожньо / помилка |
| `src/components/notifications/notification-card.tsx` | `.notif-item` | 2.7 | `NotificationCard`, `NotificationSkeletonRow`; дані — `use-notifications.ts`, переходи — `notification-route.ts` (тести) |
| `src/components/notifications/notification-bell.tsx` `NotificationBell` | `.cabinet-bell` | 2.7 | дзвіночок з лічильником «9+» на Огляді |
| `src/icons/notification-icons.tsx` | `notifications/notification-icons.tsx` | 2.7 | іконки в колі та порожній стан |
| `src/screens/budget/budget-screen.tsx`, `budget-tab-screen.tsx` | `budget-page.tsx` (≤767px) | 2.5 | підсумки, фільтри з сумами, список витрат, форма, меню, видалення |
| `src/components/budget/budget.ts`, `use-budget-mutations.ts` | логіка в `budget-page.tsx` | 2.5 | суми, нотатки (платник / валюта / підрядник), форма й тіло запиту (тести) |
| `src/components/budget/budget-row.tsx`, `budget-form-sheet.tsx`, `payer-avatar.tsx` | `.cabinet-budget-row`, дровер витрати, `BudgetPayerAvatar` | 2.5 | картка витрати, шторка форми, аватарка платника |
| `Select` `variant="outline"`, `PageHeader` `compact`, `ResponsibleAvatar` тони `parents_*`, `FilterItem.count` рядком | — | 2.5 | сумісні доповнення спільних примітивів |
| `src/screens/vendors/vendors-screen.tsx` `VendorsScreen` | `couple-my-vendors-page.tsx` (≤767px) | 2.12 | лічильники, список, меню з «Подзвонити» / «Написати SMS», порожній стан з ілюстрацією |
| `src/components/vendors/vendor-row.tsx`, `vendor-form-sheet.tsx`, `vendor-plan-sheet.tsx`, `sheet-parts.tsx` | `.cabinet-vendors-row`, дровер і модалка підрядників | 2.12 | картки, форма, список типів; `SheetHead` / `SheetActions` (кнопки в ряд); логіка — `vendors.ts` (тести). Довгий список — `Sheet scrollable`: у `fullHeight` він не гортається |
| `src/screens/inspiration/`, `src/components/inspiration/` | `couple-inspiration-page.tsx` | 2.14 | дошки, дошка, перегляд фото; зміни списку (тести), `BoardCard`, `PhotoColumns`, шторки |
| `src/lib/upload-image.ts`, `src/lib/image-url.ts` | `compress-image.ts`, `uploadFile` | 2.14 | стиснення до 500 КБ і завантаження; адреса картинки з сервера |
| `Select` `scrollable`, `EmptyState` `art` | — | 2.12 | сумісні пропи: довгий список варіантів; ілюстрація над заголовком |
| `src/ui/textarea.tsx` `Textarea` | `components/ui/textarea.tsx` (розмір l) | 2.9 | поле на кілька рядків, росте з текстом від `minHeight`; `label`, `hint`, решта props RN TextInput |
| `src/screens/contact/support-screen.tsx`, `feedback-screen.tsx` | `support-page.tsx`, `feedback-page.tsx` (≤767px) | 2.9 | форми «Підтримка» й «Відгуки і пропозиції»; у Відгуках закріплений низ «Скасувати» / «Надіслати» |
| `src/components/contact/` | логіка й частини `support-page.tsx`, `feedback-page.tsx` | 2.9 | `ContactShell` (картка форми, низ над клавіатурою, помилка з прокруткою до неї), `ContactFields`, `RatingPicker` (1–10, повторний тап знімає); `useContactForm` — ім'я й email з весілля, надсилання через `@/lib/contact-api`; текст відгуку — `contact-form.ts` (тести) |
| `src/ui/pressable.tsx` `Pressable` | `:hover` / `:active` у SCSS | 2.11b | **замість `Pressable` з react-native**: той самий API + `feedback` — `opacity` (типово: іконки, посилання, таби, поля), `overlay` (рядки шторок на всю ширину), `scale` (картки й плитки), `none` (відгук малює сам виклик); токени `opacity.press` / `opacity.card` у `motion.ts`; відгук анімований: під пальцем `duration.pressIn` (90 мс), відпускання — `spring.press`; `overlay` — шар поверх фону з радіусом самого Pressable |
| `src/icons/website-icons.tsx` | `website/website-icons.tsx` | 2.16 | `ExternalLinkIcon`, `LinkIcon`, `PencilLineIcon` (кнопки й посилання сайту-запрошення) |
