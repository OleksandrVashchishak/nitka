// Стан сервера: лише читання (/proc, systemctl is-active/show, TLS-сертифікат, файли бекапів і деплоїв).
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';

export function run(cmd: string, args: string[], timeoutMs = 5000): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs, encoding: 'utf8' }, (err, stdout) => {
      const code = err ? (typeof (err as { code?: unknown }).code === 'number' ? (err as { code: number }).code : 1) : 0;
      resolve({ code, out: String(stdout ?? '') });
    });
  });
}

export const SERVICES = ['fata-api', 'fata-web', 'postgresql', 'nginx', 'fata-bot'] as const;

export async function serviceStates(names: readonly string[] = SERVICES): Promise<Record<string, string>> {
  const { out } = await run('systemctl', ['is-active', ...names]);
  const lines = out.trim().split('\n');
  const res: Record<string, string> = {};
  names.forEach((n, i) => (res[n] = lines[i]?.trim() || 'unknown'));
  return res;
}

export async function restartCount(name: string): Promise<number> {
  const { out } = await run('systemctl', ['show', '-p', 'NRestarts', '--value', name]);
  const n = Number(out.trim());
  return Number.isFinite(n) ? n : 0;
}

/**
 * Чи йде зараз деплой: deploy.sh створює .deploying і прибирає його на виході.
 * Сам flock не чіпаємо — інакше бот міг би на мить перехопити замок і зірвати деплой.
 * Позначка старша за 40 хв — вважаємо, що деплой завис/впав (таймаут Actions 25 хв).
 */
export async function deployRunning(marker = '/srv/fata/.deploying'): Promise<boolean> {
  try {
    const st = await fs.stat(marker);
    return Date.now() - st.mtimeMs < 40 * 60_000;
  } catch {
    return false;
  }
}

export async function httpOk(url: string, timeoutMs = 5000): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'manual' });
    return res.status < 500;
  } catch {
    return false;
  }
}

export interface MemInfo {
  totalMb: number;
  availMb: number;
  swapTotalMb: number;
  swapFreeMb: number;
}

export function parseMeminfo(text: string): MemInfo {
  const get = (k: string) => {
    const m = new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(text);
    return m ? Math.round(Number(m[1]) / 1024) : 0;
  };
  return {
    totalMb: get('MemTotal'),
    availMb: get('MemAvailable'),
    swapTotalMb: get('SwapTotal'),
    swapFreeMb: get('SwapFree'),
  };
}

export async function memInfo(): Promise<MemInfo> {
  const text = await fs.readFile('/proc/meminfo', 'utf8').catch(() => '');
  if (!text) {
    const total = Math.round(os.totalmem() / 1048576);
    return { totalMb: total, availMb: Math.round(os.freemem() / 1048576), swapTotalMb: 0, swapFreeMb: 0 };
  }
  return parseMeminfo(text);
}

/** RAM+swap, зайнято у %. */
export function memUsedPct(m: MemInfo): number {
  const total = m.totalMb + m.swapTotalMb;
  if (total <= 0) return 0;
  const used = m.totalMb - m.availMb + (m.swapTotalMb - m.swapFreeMb);
  return Math.round((used / total) * 100);
}

export async function diskInfo(p = '/'): Promise<{ totalGb: number; freeGb: number; usedPct: number }> {
  const s = await fs.statfs(p);
  const total = s.blocks * s.bsize;
  const free = s.bavail * s.bsize;
  const used = total - s.bfree * s.bsize;
  return {
    totalGb: total / 1e9,
    freeGb: free / 1e9,
    usedPct: Math.round((used / (used + free)) * 100),
  };
}

export function sslDaysLeft(host: string, timeoutMs = 4000): Promise<number | null> {
  return new Promise((resolve) => {
    const sock = tls.connect({ host, port: 443, servername: host, timeout: timeoutMs }, () => {
      const cert = sock.getPeerCertificate();
      sock.end();
      if (!cert?.valid_to) return resolve(null);
      resolve(Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86_400_000));
    });
    sock.on('error', () => resolve(null));
    sock.on('timeout', () => {
      sock.destroy();
      resolve(null);
    });
  });
}

export interface BackupFile {
  name: string;
  size: number;
  mtime: Date;
}

export async function latestBackups(dir: string): Promise<{ db?: BackupFile; uploads?: BackupFile }> {
  const names = await fs.readdir(dir).catch(() => [] as string[]);
  const pick = async (prefix: string, suffix: string) => {
    const list = names.filter((n) => n.startsWith(prefix) && n.endsWith(suffix)).sort();
    const last = list[list.length - 1];
    if (!last) return undefined;
    const st = await fs.stat(path.join(dir, last));
    return { name: last, size: st.size, mtime: st.mtime };
  };
  return { db: await pick('db-', '.dump'), uploads: await pick('uploads-', '.tar.gz') };
}

/** Останні рядки текстового файлу (файли маленькі — читаємо цілком). */
export async function lastLines(file: string, n: number): Promise<string[]> {
  const text = await fs.readFile(file, 'utf8').catch(() => '');
  return text.split('\n').filter(Boolean).slice(-n);
}

// ---------- Журнал бекапів (пише deploy/backup.sh) ----------
// Формат рядка: <ISO-час>\t<ok|fail>\t<r2: МБ у bucket або -|skip>\t<коментар>

export interface BackupLogEntry {
  time: Date;
  ok: boolean;
  r2Mb: number | null;
  note: string;
}

export function parseBackupLog(line: string): BackupLogEntry | null {
  const [t, status, r2, ...rest] = line.split('\t');
  const time = new Date(t);
  if (!t || Number.isNaN(time.getTime())) return null;
  const mb = Number(r2);
  return { time, ok: status === 'ok', r2Mb: r2 && Number.isFinite(mb) ? mb : null, note: rest.join('\t') };
}

// ---------- Журнал деплоїв (пише deploy/deploy.sh) ----------
// Формат рядка: <ISO-час>\t<sha>\t<ok|build_failed|rollback|rollback_failed>\t<повідомлення коміту>

export interface DeployEntry {
  time: Date;
  sha: string;
  result: string;
  message: string;
}

export function parseDeployLine(line: string): DeployEntry | null {
  const [t, sha, result, ...rest] = line.split('\t');
  const time = new Date(t);
  if (!t || !sha || Number.isNaN(time.getTime())) return null;
  return { time, sha, result: result || '?', message: rest.join('\t') };
}

export const DEPLOY_ICONS: Record<string, string> = {
  ok: '✅',
  build_failed: '❌ збірка',
  rollback: '↩️ відкат',
  rollback_failed: '🔥 відкат не вдався',
};

// ---------- fail2ban ----------

export async function fail2banBanned(): Promise<{ current: number | null; total: number | null }> {
  // sudoers дозволяє рівно цю команду без пароля (deploy/sudoers-fata).
  const { code, out } = await run('sudo', ['-n', '/usr/bin/fail2ban-client', 'status', 'sshd']);
  if (code !== 0) return { current: null, total: null };
  const cur = /Currently banned:\s+(\d+)/.exec(out);
  const tot = /Total banned:\s+(\d+)/.exec(out);
  return { current: cur ? Number(cur[1]) : null, total: tot ? Number(tot[1]) : null };
}
