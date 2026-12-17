// Чисті функції форматування звітів (без БД і мережі) — їх покривають тести.
import { esc } from './telegram';
import { fmtKyiv, kyivDate } from './time';

export interface PeriodCounts {
  users: number;
  usersGoogle: number;
  weddings: number;
  guests: number;
  sitesPublished: number;
  active: number;
  contacts: number;
  appDevices?: number;
  appIos?: number;
  appAndroid?: number;
}

export interface VisitsLine {
  visitors: number;
  pageviews: number;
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

type CoreKey = 'users' | 'weddings' | 'guests' | 'sitesPublished' | 'active' | 'contacts';

const ROWS: Array<[CoreKey, string]> = [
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

export function formatPeriod(
  title: string,
  cur: PeriodCounts,
  prev?: PeriodCounts,
  totals?: Totals,
  visits?: { cur: VisitsLine | null; prev?: VisitsLine | null },
): string {
  const lines = [`<b>${esc(title)}</b>`, ''];
  for (const [key, label] of ROWS) {
    let line = `${label}: <b>${cur[key]}</b>`;
    if (key === 'users' && cur.users > 0) line += ` (Google: ${cur.usersGoogle})`;
    if (prev) line += `  <i>${pctChange(cur[key], prev[key])}</i>`;
    const tk = TOTAL_KEYS[key];
    if (totals && tk) line += `  · всього ${totals[tk]}`;
    lines.push(line);
  }
  if (cur.appDevices !== undefined) {
    let line = `📱 Нові пристрої в апці: <b>${cur.appDevices}</b>`;
    if (cur.appDevices > 0) line += ` (iOS ${cur.appIos ?? 0} · Android ${cur.appAndroid ?? 0})`;
    if (prev?.appDevices !== undefined) line += `  <i>${pctChange(cur.appDevices, prev.appDevices)}</i>`;
    lines.push(line);
  }
  if (visits?.cur) {
    const v = visits.cur;
    let line = `👀 Відвідувачі сайту: <b>${v.visitors}</b> (переглядів ${v.pageviews})`;
    if (visits.prev) line += `  <i>${pctChange(v.visitors, visits.prev.visitors)}</i>`;
    lines.push(line);
    if (v.visitors > 0) lines.push(`🎯 Конверсія відвідувач → реєстрація: <b>${conversion(cur.users, v.visitors)}</b>`);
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

/** Частка у відсотках з одним знаком (конверсії бувають < 1%). */
export function conversion(part: number, whole: number): string {
  if (whole <= 0) return '—';
  const p = (part / whole) * 100;
  return `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`;
}

export function formatReferrers(rows: Array<{ source: string; visitors: number }> | null, days = 30): string {
  if (rows === null) return '';
  const lines = ['', `<b>🌍 Переходи на сайт (Umami, ${days} днів)</b>`];
  if (rows.length === 0) lines.push('Даних поки немає.');
  rows.forEach((r, i) => lines.push(`${i + 1}. ${esc(r.source)} — <b>${r.visitors}</b>`));
  return lines.join('\n');
}

export interface ProductData {
  rsvp: Record<string, number>;
  sites: Array<{ slug: string; visitors: number; views: number }> | null;
  sleeping: { total: number; list: Array<{ name: string; email: string; lastDay: string }> };
  app: { ios: number; android: number; other: number; users: number };
  siteUrl: string;
  today: string;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function formatProduct(d: ProductData): string {
  const yes = d.rsvp.YES ?? 0;
  const no = d.rsvp.NO ?? 0;
  const maybe = d.rsvp.MAYBE ?? 0;
  const lines = ['<b>🧭 Продукт</b>', '', '<b>RSVP гостей за 7 днів</b>'];
  lines.push(
    yes + no + maybe === 0
      ? 'Ще ніхто не відповідав.'
      : `Відповіли: <b>${yes + no + maybe}</b> — так ${yes} · ні ${no} · можливо ${maybe}`,
  );

  lines.push('', '<b>Сайти-запрошення, які відкривають (7 днів)</b>');
  if (d.sites === null) lines.push('Umami ще не підключено.');
  else if (d.sites.length === 0) lines.push('Переглядів поки немає.');
  else
    d.sites.forEach((s, i) =>
      lines.push(`${i + 1}. ${esc(d.siteUrl)}/w/${esc(s.slug)} — ${s.visitors} відвідувачів, ${s.views} переглядів`),
    );

  lines.push('', '<b>📱 Мобільна апка</b>');
  const devices = d.app.ios + d.app.android + d.app.other;
  lines.push(
    devices === 0
      ? 'Пристроїв ще немає.'
      : `Пристроїв: <b>${devices}</b> (iOS ${d.app.ios} · Android ${d.app.android}${d.app.other ? ` · інші ${d.app.other}` : ''}), юзерів з апкою: ${d.app.users}`,
  );

  lines.push('', `<b>😴 Заснули</b> (реєстрація за 60 днів, не заходили 7+ днів): <b>${d.sleeping.total}</b>`);
  for (const u of d.sleeping.list) {
    lines.push(`• ${esc(u.name)} · <code>${esc(u.email)}</code> — ${daysBetween(u.lastDay, d.today)} дн. тому`);
  }
  if (d.sleeping.total > d.sleeping.list.length) lines.push(`…і ще ${d.sleeping.total - d.sleeping.list.length}`);
  return lines.join('\n');
}

export interface UserCardData {
  name: string;
  email: string;
  role: string;
  google: boolean;
  verified: boolean;
  blocked: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
  member: boolean;
  weddingDate: Date | null;
  city: string | null;
  guests: number;
  guestsYes: number;
  slug: string | null;
  published: boolean;
  lastDay: string | null;
  activeDays: number;
  contacts: number;
  devices: number;
}

function ddmmyyyy(d: Date | string): string {
  const s = typeof d === 'string' ? d : kyivDate(d);
  const [y, m, day] = s.split('-');
  return `${day}.${m}.${y}`;
}

export function formatUserCard(u: UserCardData, siteUrl: string): string {
  const flags = [
    u.google ? 'Google' : 'email + пароль',
    u.verified || u.google ? 'email ✅' : 'email не підтверджено ❌',
  ];
  if (u.role !== 'COUPLE') flags.push(`роль ${esc(u.role)}`);
  if (u.blocked) flags.push('🚫 заблоковано');
  const lines = [
    `👤 <b>${esc(u.name)}</b> · <code>${esc(u.email)}</code>`,
    flags.join(' · '),
    `Реєстрація: ${ddmmyyyy(u.createdAt)} · останній вхід: ${u.lastLoginAt ? fmtKyiv(u.lastLoginAt) : '—'}`,
    `Активних днів: ${u.activeDays}${u.lastDay ? ` (останній ${ddmmyyyy(u.lastDay)})` : ''}`,
  ];
  if (u.weddingDate) {
    lines.push(
      `💍 ${u.member ? 'Партнер у весіллі' : 'Весілля'}: ${ddmmyyyy(u.weddingDate)}${u.city ? `, ${esc(u.city)}` : ''} · гостей ${u.guests} (так: ${u.guestsYes})`,
    );
  } else {
    lines.push('💍 Онбординг не пройдено');
  }
  lines.push(
    u.slug
      ? `🌐 Сайт: ${esc(siteUrl)}/w/${esc(u.slug)} (${u.published ? 'опубліковано' : 'чернетка'})`
      : '🌐 Сайту немає',
  );
  lines.push(`📱 Пристроїв в апці: ${u.devices} · ✉️ звернень: ${u.contacts}`);
  return lines.join('\n');
}
