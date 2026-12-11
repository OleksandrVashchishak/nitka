/*
 * Аудит ховерів кабінету (docs/web-motion-premium-plan.md, крок 2).
 *
 * Як запустити: відкрити сторінку кабінету на десктопі (ширина ≥ 1024),
 * вставити весь файл у консоль DevTools і натиснути Enter.
 * Виводить клікабельні елементи:
 *   - без жодного правила :hover;
 *   - з transition 0s (ховер міняє колір ривком).
 * Мета — обидві таблиці порожні на кожній сторінці кабінету.
 */
(() => {
  /** Розбиває список селекторів по комах верхнього рівня (не всередині :is(), :not()). */
  const splitSelectors = (text) => {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === "(") depth++;
      else if (c === ")") depth--;
      else if (c === "," && depth === 0) {
        parts.push(text.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(text.slice(start));
    return parts.map((p) => p.trim()).filter(Boolean);
  };

  const hoverBases = [];
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules && !rule.selectorText) walk(rule.cssRules);
      if (!rule.selectorText || !rule.selectorText.includes(":hover")) continue;
      for (const sel of splitSelectors(rule.selectorText)) {
        if (!sel.includes(":hover")) continue;
        // Прибираємо :hover і все, що йде після нього в тому ж складеному селекторі
        // (::before, вкладені частини) — лишається елемент, на який наводять.
        const base = sel.replace(/:hover[^\s>+~]*/g, "").replace(/::?(before|after)$/, "").trim();
        if (base) hoverBases.push(base);
        // `.card:has(.link:hover) …` — наводять на .link, тож враховуємо і його.
        const has = sel.indexOf(":has(");
        if (has !== -1) {
          let depth = 0;
          for (let i = has + 4; i < sel.length; i++) {
            if (sel[i] === "(") depth++;
            else if (sel[i] === ")" && --depth === 0) {
              const inner = sel.slice(has + 5, i).replace(/:hover[^\s>+~)]*/g, "").trim();
              if (inner) hoverBases.push(inner);
              break;
            }
          }
        }
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules);
    } catch {
      /* чужий домен */
    }
  }

  const matchesAny = (el) =>
    hoverBases.some((sel) => {
      try {
        return el.matches(sel);
      } catch {
        return false;
      }
    });

  const label = (el) =>
    `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).join(".")} — ${(
      el.getAttribute("aria-label") || el.textContent || ""
    )
      .trim()
      .slice(0, 40)}`;

  const clickable = [
    ...document.querySelectorAll('a, button, [role="button"], [role="checkbox"], [role="tab"], summary'),
  ].filter((el) => el.offsetParent && !el.disabled);

  const noHover = clickable.filter((el) => !matchesAny(el)).map(label);
  const instant = clickable
    .filter((el) =>
      getComputedStyle(el)
        .transitionDuration.split(",")
        .every((d) => parseFloat(d) === 0),
    )
    .map(label);

  console.log(`Клікабельних: ${clickable.length}`);
  console.log(`Без :hover: ${noHover.length}`);
  if (noHover.length) console.table([...new Set(noHover)]);
  console.log(`transition 0s: ${instant.length}`);
  if (instant.length) console.table([...new Set(instant)]);
  return { noHover, instant };
})();
