---
paths:
  - "apps/mobile/**"
  - "docs/mobileApp/**"
---

<!-- Дзеркало .cursor/rules/mobile.mdc — правити обидва. -->

# Мобільна апка (apps/mobile)

React Native + Expo. Повторює мобільний адаптив кабінету 1:1, але з нативним мобільним відчуттям. Уся документація — `docs/mobileApp/` (почати з `README.md` і `PLAN.md`).

## Завжди

- **Один крок `PLAN.md` за раз.** Нічого «заодно». Після кроку: `[x]` у плані, рядок у Журналі, коміт `mobile: <крок> <коротко>`.
- **Адаптив вебу — джерело правди**: екрани, стани, тексти, числа з `@media (max-width: 768px)`. Немає в адаптиві — питати, не вигадувати.
- **Мобільні патерни замість веб-імітацій**: шторка (`Sheet`) замість модалок і дроверів, native stack зі свайпом назад, pull-to-refresh, haptics за мапою (`DESIGN-SYSTEM.md`).
- **Спільна логіка** — імпорт з `apps/web/src/lib/*`, не копіювати. Заборонено імпортувати `react-dom`, `next/*`, `apps/web/src/components|app|styles`.
- **Веб і API не чіпати**, якщо крок прямо не вимагає. Зміни API тільки сумісні зі старими версіями апки (`API.md`).
- **Стилі** — `StyleSheet` + токени `src/theme/`. Жодних хардкод-кольорів і розмірів. Без UI-кітів і Tailwind.
- **Анімації** — Reanimated, тільки токени `src/theme/motion.ts` (з `_motion.scss`), лише opacity/transform, закриття швидше за відкриття, Reduce Motion.
- **Нова бібліотека** — тільки із записом у `DECISIONS.md`.
- **Expo змінюється з кожним SDK**: перед роботою з API Expo/RN — `apps/mobile/AGENTS.md` (доки під версію SDK, не з пам'яті). Пакети — `npx expo install`. `android/`/`ios/` генеруються, руками не правити.
- **Перевірка UI-кроку**: `npm run mobile:check`, скриншот емулятора vs адаптив на 375, Maestro-флоу. Для iOS — запис «потрібна перевірка на айфоні» (`TESTING.md`).
- Тексти українською, бренд **fata.studio**.

Деталі: `docs/mobileApp/DEV-RULES.md`, `TESTING.md`, `DESIGN-SYSTEM.md`, `API.md`.
