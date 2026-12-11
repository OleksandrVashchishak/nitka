---
paths:
  - "apps/web/**/*.{tsx,ts,scss}"
---

<!-- Дзеркало .cursor/rules/motion.mdc — правити обидва. -->

# Motion (анімації кабінету)

Анімації мають бути майже непомітні: прибирають «смикання», але не відволікають і не гальмують.
Повний план і обґрунтування: `docs/motion-plan.md`, premium-шар для десктопу: `docs/web-motion-premium-plan.md`. Токени й патерни: `apps/web/src/styles/ui/_motion.scss`.

## Завжди

- **Тільки токени.** Жодних `0.2s ease` чи власних cubic-bezier у новому коді:
  - тривалість: `--motion-duration-fast` (120 мс, hover/мікро), `-base` (180 мс, дропдауни), `-slow` (240 мс, модалки/контент), `-exit` (140 мс, закриття)
  - криві: `--motion-ease-standard`, `--motion-ease-enter` (поява), `--motion-ease-exit` (зникнення)
  - амплітуда: `--motion-shift` (6px), `--motion-shift-sm` (4px), `--motion-scale` (0.97)
  - натискання й ховер: `--motion-duration-press` (90 мс), `--motion-duration-hover-out` (200 мс — вихід з ховера м'якший за вхід `-fast`)
  - пружини для `scale` / `translate`: `--motion-spring` (без відскоку) з тривалістю `--motion-duration-spring-press` (260) чи `-settle` (380); `--motion-spring-pop` (відскок ~4%) з `--motion-duration-spring-pop` (420). Колір і прозорість — на кривих, не на пружинах.
- **Ховер — тільки в `@media (hover: hover)`**, інакше залипає після тапу на мобільному вебі.
- **Ховер асиметричний:** `--_hover-t: var(--motion-duration-hover-out)` у базі, `:hover` ставить `-fast`, `:active` — `-press`. Натискання `scale: 0.97` (картки 0.99, іконки 0.92), відпускання пружиною.
- **Кожен клікабельний елемент має ховер.** Рецепти за типами (посилання, іконка, фото, чекбокс) — у `apps/web/src/styles/cabinet/interactions.scss`; новий елемент того ж типу додай у відповідний `:is(...)`, а не пиши власний ховер.
- Елементи без власного `transition` отримують базовий (колір/прозорість) з `_motion.scss` через `:where()`. `translate`/`scale` туди не додавати — ними JS тягає розсадку.
- **Анімуємо лише `opacity` і `translate` / `scale`** (окремі властивості). Не `height`/`width`/`top`/`margin`. Не `transform` у keyframes, якщо елемент позиціонується інлайн-`transform` (меню).
- **Закриття швидше за відкриття** або без анімації.
- **Reduced motion** обробляється глобально: токени зсуву/масштабу стають 0/1, лишається fade. Окремі `@media (prefers-reduced-motion)` не потрібні, якщо використовуєш токени.

## Готові патерни

| Що | Як |
|---|---|
| Модалка / дровер | `CabinetOverlay` — уже анімований, нічого не додавати |
| Дропдаун / поповер, що монтується умовно | додати клас у список у `_motion.scss` (`motion-drop-in`) або клас `.motion-drop` |
| Список, що з'являється | `const staggerRef = useStaggerOnce();` → `<ul ref={staggerRef}>` (тільки перша поява, пошук/фільтри не анімуються) |
| Блок, що з'являється | `.motion-rise` / `.motion-fade` / `.motion-pop` |
| Кроки візарда | умовний рендер кроку + `motion-step-in` |
| Перехід сторінки | нічого: `.cabinet-main > *` робить fade сам |
| Активний пункт меню / фільтра / сегмента | `useSlidingIndicator(activeKey)` + `<span ref={indicatorRef} className="motion-indicator ..." />` у контейнері; колір пігулки — у `interactions.scss` |
| Закриття дропдауна, що монтується умовно | `const { mounted, closing } = usePresence(open)` → рендер за `mounted`, клас `motion-closing` за `closing` |
| Число, що змінюється (суми, %, лічильники) | `<CountUp value={n} format={...} />` |
| Додавання / видалення рядка списку | нічого: `useStaggerOnce` на `<ul>`/`<ol>` уже анімує поодинокі зміни (lib/list-motion.ts) |
| Контекстне меню рядка | нічого: `CabinetContextMenu` сам гасне при закритті |
| Перевірити ховери сторінки | `apps/web/scripts/audit-hover.js` у консоль DevTools |
| Помилка поля | нічого: `aria-invalid="true"` на `.fata-text-input` / `-textarea` / `-select` сам дає shake |

## Не можна

- `transform`/`translate` на контейнері, всередині якого є `position: fixed` (мобільні панелі, оверлеї) — fixed «відклеюється». Для таких — лише `opacity`.
- Анімація на кожен символ пошуку чи зміну фільтра.
- Stagger довший за 8 елементів, нескінченні декоративні анімації в кабінеті, ripple.
- Бібліотеки анімацій (framer-motion тощо) — усе на CSS.
- Публічний сайт `/w/[slug]` і лендінг живуть за своїми правилами, ці токени там не обов'язкові.
