// Читання хвоста логів nginx і fail2ban за вікно часу (з кінця файлу, без читання всього файлу).
import { promises as fs } from 'node:fs';
import { kyivLocalToDate } from './time';

export interface AccessEntry {
  ip: string;
  time: number;
  method: string;
  path: string;
  status: number;
}

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

// combined: $remote_addr - $remote_user [$time_local] "$request" $status $body_bytes_sent "$http_referer" "$http_user_agent"
const ACCESS_RE =
  /^(\S+) \S+ \S+ \[(\d{2})\/(\w{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})\] "([^"]*)" (\d{3}) /;

/** Час з рядка access.log (мс) або NaN. */
export function accessTime(line: string): number {
  const m = ACCESS_RE.exec(line);
  if (!m) return NaN;
  return parseAccessTime(m);
}

function parseAccessTime(m: RegExpExecArray): number {
  const mon = MONTHS[m[3]];
  if (mon === undefined) return NaN;
  const local = Date.UTC(Number(m[4]), mon, Number(m[2]), Number(m[5]), Number(m[6]), Number(m[7]));
  const off = (Number(m[9]) * 60 + Number(m[10])) * 60_000 * (m[8] === '-' ? -1 : 1);
  return local - off;
}

export function parseAccessLine(line: string): AccessEntry | null {
  const m = ACCESS_RE.exec(line);
  if (!m) return null;
  const time = parseAccessTime(m);
  if (Number.isNaN(time)) return null;
  const req = m[11].split(' ');
  const method = req.length >= 2 ? req[0] : '-';
  const rawPath = req.length >= 2 ? req[1] : m[11];
  const path = rawPath.split('?')[0] || '/';
  return { ip: m[1], time, method, path, status: Number(m[12]) };
}

// fail2ban.log: "2026-12-17 16:01:02,123 fail2ban.actions        [812]: NOTICE  [sshd] Ban 1.2.3.4"
const F2B_RE = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/;

export function fail2banTime(line: string): number {
  const m = F2B_RE.exec(line);
  if (!m) return NaN;
  return kyivLocalToDate(+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]).getTime();
}

export function isBanLine(line: string): boolean {
  return /\]\s+Ban\s+\S+/.test(line) && !/Unban/.test(line);
}

const CHUNK = 256 * 1024;

/**
 * Рядки файлу з часом >= since (за зростанням). Читає з кінця шматками, зупиняється на першому старішому
 * рядку або коли прочитано maxBytes. Повертає також, чи обрізано через ліміт.
 */
export async function tailSince(
  file: string,
  since: number,
  timeOf: (line: string) => number,
  maxBytes = 64 * 1024 * 1024,
): Promise<{ lines: string[]; truncated: boolean; reachedStart: boolean }> {
  let fh: fs.FileHandle;
  try {
    fh = await fs.open(file, 'r');
  } catch {
    return { lines: [], truncated: false, reachedStart: true };
  }
  try {
    const size = (await fh.stat()).size;
    let pos = size;
    let carry = '';
    const out: string[][] = [];
    let read = 0;
    while (pos > 0) {
      if (read >= maxBytes) return { lines: out.reverse().flat(), truncated: true, reachedStart: false };
      const len = Math.min(CHUNK, pos);
      pos -= len;
      const buf = Buffer.alloc(len);
      await fh.read(buf, 0, len, pos);
      read += len;
      const text = buf.toString('utf8') + carry;
      const parts = text.split('\n');
      carry = pos > 0 ? (parts.shift() ?? '') : '';
      const keep: string[] = [];
      let older = false;
      for (let i = parts.length - 1; i >= 0; i--) {
        const line = parts[i];
        if (!line) continue;
        const t = timeOf(line);
        if (Number.isNaN(t)) continue;
        if (t < since) {
          older = true;
          break;
        }
        keep.push(line);
      }
      out.push(keep.reverse());
      if (older) return { lines: out.reverse().flat(), truncated: false, reachedStart: false };
    }
    if (carry) {
      const t = timeOf(carry);
      if (!Number.isNaN(t) && t >= since) out.push([carry]);
    }
    return { lines: out.reverse().flat(), truncated: false, reachedStart: true };
  } finally {
    await fh.close();
  }
}

/** Хвіст з урахуванням ротації: якщо поточний файл почався пізніше since — дочитуємо file.1. */
export async function tailRotated(
  file: string,
  since: number,
  timeOf: (line: string) => number,
): Promise<{ lines: string[]; truncated: boolean }> {
  const cur = await tailSince(file, since, timeOf);
  if (!cur.reachedStart || cur.truncated) return cur;
  const prev = await tailSince(`${file}.1`, since, timeOf);
  return { lines: [...prev.lines, ...cur.lines], truncated: prev.truncated };
}

// ---------- Агрегати ----------

export interface TrafficSummary {
  total: number;
  uniqueIps: number;
  s4xx: number;
  s5xx: number;
  s429: number;
  topIps: Array<[string, number]>;
  top404: Array<[string, number]>;
}

function top(map: Map<string, number>, n: number): Array<[string, number]> {
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
}

export function summarize(entries: AccessEntry[]): TrafficSummary {
  const ips = new Map<string, number>();
  const nf = new Map<string, number>();
  let s4xx = 0;
  let s5xx = 0;
  let s429 = 0;
  for (const e of entries) {
    ips.set(e.ip, (ips.get(e.ip) ?? 0) + 1);
    if (e.status >= 400 && e.status < 500) s4xx++;
    if (e.status >= 500) s5xx++;
    if (e.status === 429) s429++;
    if (e.status === 404) nf.set(e.path, (nf.get(e.path) ?? 0) + 1);
  }
  return { total: entries.length, uniqueIps: ips.size, s4xx, s5xx, s429, topIps: top(ips, 5), top404: top(nf, 5) };
}

/** Найактивніший IP у вікні (для алерту про сплеск). */
export function busiestIp(entries: AccessEntry[]): [string, number] | null {
  const ips = new Map<string, number>();
  for (const e of entries) ips.set(e.ip, (ips.get(e.ip) ?? 0) + 1);
  return top(ips, 1)[0] ?? null;
}

/** Невдалі спроби входу: 401 (невірний пароль) або 429 (вже відрізано лімітом) на POST /api/auth/login. */
export function failedLogins(entries: AccessEntry[]): AccessEntry[] {
  return entries.filter(
    (e) => e.method === 'POST' && e.path === '/api/auth/login' && (e.status === 401 || e.status === 429),
  );
}
