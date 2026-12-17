// Час за Києвом. «Сьогодні» = з 00:00 Europe/Kyiv.

export const TZ = 'Europe/Kyiv';

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});

export interface KyivParts {
  y: number;
  m: number;
  d: number;
  h: number;
  min: number;
  s: number;
  /** 1 = понеділок … 7 = неділя */
  weekday: number;
}

const WD: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export function kyivParts(date: Date): KyivParts {
  const p: Record<string, string> = {};
  for (const { type, value } of partsFmt.formatToParts(date)) p[type] = value;
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    h: Number(p.hour),
    min: Number(p.minute),
    s: Number(p.second),
    weekday: WD[p.weekday] ?? 1,
  };
}

/** Зсув Києва від UTC у мілісекундах у момент date. */
function offsetMs(date: Date): number {
  const p = kyivParts(date);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Момент 00:00 за Києвом дня, у який припадає date, мінус daysBack днів. */
export function kyivMidnight(date: Date, daysBack = 0): Date {
  const p = kyivParts(date);
  const guess = Date.UTC(p.y, p.m - 1, p.d - daysBack);
  // Перехід на літній час у Києві о 03:00/04:00, тож зсув опівночі коректний.
  return new Date(guess - offsetMs(new Date(guess)));
}

/** Місцевий київський час (як у логах fail2ban) → момент. */
export function kyivLocalToDate(y: number, m: number, d: number, h: number, min: number, s: number): Date {
  const guess = Date.UTC(y, m - 1, d, h, min, s);
  const first = guess - offsetMs(new Date(guess));
  // Повторна корекція — на випадок переходу на літній/зимовий час між guess і результатом.
  return new Date(guess - offsetMs(new Date(first)));
}

/** 'YYYY-MM-DD' за Києвом. */
export function kyivDate(date: Date): string {
  const p = kyivParts(date);
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

export function fmtKyiv(date: Date, withDate = true): string {
  const p = kyivParts(date);
  const hm = `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
  return withDate ? `${String(p.d).padStart(2, '0')}.${String(p.m).padStart(2, '0')} ${hm}` : hm;
}
