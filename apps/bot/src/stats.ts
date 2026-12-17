// Чисті функції форматування звітів (без БД і мережі) — їх покривають тести.
import { esc } from './telegram';

export interface PeriodCounts {
  users: number;
  usersGoogle: number;
  weddings: number;
  guests: number;
  sitesPublished: number;
  active: number;
  contacts: number;
}

export interface Totals {
  users: number;
  weddings: number;
  guests: number;
  sitesPublished: number;
  contacts: number;
}

export interface Funnel {
  registered: number;
  verified: number;
  withWedding: number;
  withGuest: number;
  withSite: number;
  published: number;
}

export interface SourceRow {
  source: string;
  count: number;
}

/** ▲/▼ у відсотках відносно попереднього періоду. */
export function pctChange(cur: number, prev: number): string {
  if (prev === 0 && cur === 0) return '—';
  if (prev === 0) return '▲ нове';
  const pct = Math.round(((cur - prev) / prev) * 100);
  if (pct === 0) return '= 0%';
  return pct > 0 ? `▲ ${pct}%` : `▼ ${Math.abs(pct)}%`;
}

export function pct(part: number, whole: number): string {
  if (whole <= 0) return '—';
  return `${Math.round((part / whole) * 100)}%`;
}

const ROWS: Array<[keyof PeriodCounts, string]> = [
  ['users', '👤 Нові юзери'],
  ['weddings', '💍 Нові весілля'],
  ['guests', '👥 Додано гостей'],
  ['sitesPublished', '🌐 Опубліковано сайтів'],
  ['active', '🔥 Активні юзери'],
  ['contacts', '✉️ Звернення'],
];

const TOTAL_KEYS: Partial<Record<keyof PeriodCounts, keyof Totals>> = {
  users: 'users',
  weddings: 'weddings',
  guests: 'guests',
  sitesPublished: 'sitesPublished',
  contacts: 'contacts',
};

export function formatPeriod(title: string, cur: PeriodCounts, prev?: PeriodCounts, totals?: Totals): string {
  const lines = [`<b>${esc(title)}</b>`, ''];
  for (const [key, label] of ROWS) {
    let line = `${label}: <b>${cur[key]}</b>`;
    if (key === 'users' && cur.users > 0) line += ` (Google: ${cur.usersGoogle})`;
    if (prev) line += `  <i>${pctChange(cur[key], prev[key])}</i>`;
    const tk = TOTAL_KEYS[key];
    if (totals && tk) line += `  · всього ${totals[tk]}`;
    lines.push(line);
  }
  if (prev) lines.push('', '<i>▲/▼ — порівняно з попереднім таким самим періодом</i>');
  return lines.join('\n');
}

export function formatFunnel(f: Funnel, days = 30): string {
  const steps: Array<[string, number]> = [
    ['Зареєструвались', f.registered],
    ['Підтвердили email', f.verified],
    ['Пройшли онбординг', f.withWedding],
    ['Додали гостя', f.withGuest],
    ['Створили сайт', f.withSite],
    ['Опублікували сайт', f.published],
  ];
  const lines = [`<b>🔻 Воронка за ${days} днів</b>`, ''];
  steps.forEach(([label, n], i) => {
    const share = i === 0 ? '' : `  (${pct(n, f.registered)})`;
    lines.push(`${i + 1}. ${label}: <b>${n}</b>${share}`);
  });
  if (f.registered === 0) lines.push('', 'Поки ніхто не зареєструвався.');
  return lines.join('\n');
}

export function formatSources(rows: SourceRow[], days = 30): string {
  const total = rows.reduce((s, r) => s + r.count, 0);
  const lines = [`<b>📣 Звідки приходять (${days} днів)</b>`, ''];
  if (total === 0) {
    lines.push('Даних поки немає.');
    return lines.join('\n');
  }
  rows.forEach((r, i) => lines.push(`${i + 1}. ${esc(r.source)} — <b>${r.count}</b> (${pct(r.count, total)})`));
  lines.push('', `Усього відповідей: ${total}`);
  return lines.join('\n');
}

export function truncate(s: string, max: number): string {
  const clean = s.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}
