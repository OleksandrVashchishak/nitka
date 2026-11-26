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

- Основні для кабінету: **Akzidenz Grotesk Pro** (`--font-akzidenz`, `--font-display` — розширене накреслення), шрифт `--font-sans`, Cormorant Garamond (`--font-script`), MAK (`--font-mak`).
- Перед стартом з'ясувати, який шрифт стоїть за `--font-sans`, і які накреслення реально використовуються в кабінеті. Переносимо тільки їх.
- Для RN потрібні **ttf/otf** (woff2 не підтримується). Google-шрифти беремо через `@expo-google-fonts/*`.
- **Ліцензія Akzidenz на вбудовування в мобільну апку** — питання до власника до релізу.
- В RN кожне накреслення — окрема `fontFamily` (`Akzidenz-Medium`, а не `fontWeight: 500`). Мапа «вага → сімейство» живе в `typography.ts`.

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

Додатково для мобілки (у вебі немає): **пружини** для жестів і шторок (`spring.gentle`, `spring.snappy`). Параметри підбираємо на кроці 1.1 і фіксуємо тут.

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
| Контекстне меню (`cabinet-context-menu`) | шторка дій або довгий тап (вирішити на кроці 1.6, однаково по всій апці) |
| Підтвердження видалення (модалка) | `ConfirmSheet` |
| Кнопка «оновити» / перезавантаження | pull-to-refresh на всіх списках |
| Перехід сторінки (fade) | native stack: свайп назад на iOS, «Назад» на Android |
| Дії над рядком (кнопки/меню) | свайп по рядку + ті самі дії в меню (дублювати, не замінювати) |
| Hover-стани | press-стан: `scale.press` + легке затемнення |
| Тост (`toast-viewport`) | тост зверху під безпечною зоною, закривається свайпом |
| `<input type=file>` | `expo-image-picker` (камера/галерея) |
| Посилання «поділитися» | нативний share sheet |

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

## 6. Каталог компонентів

Заповнюється по ходу розробки: компонент → веб-аналог → де використовується. Перш ніж створювати новий компонент, шукати тут.

| Компонент (`src/ui` / `src/components`) | Веб-аналог | Крок | Примітки |
|---|---|---|---|
| — | — | — | — |
