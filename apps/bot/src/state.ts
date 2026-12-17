// Стан між рестартами: до якого моменту вже сповіщали, коли слали алерти та звіти.
import { promises as fs } from 'node:fs';

export interface BotState {
  /** offset для getUpdates */
  updateOffset: number;
  /** ISO-час останньої побаченої події */
  lastUserAt?: string;
  lastContactAt?: string;
  lastSiteAt?: string;
  /** тип алерту → ISO-час останнього надсилання */
  alerts: Record<string, string>;
  /** 'YYYY-MM-DD' останнього вечірнього / тижневого звіту */
  lastEvening?: string;
  lastWeekly?: string;
  /** До якого моменту вже переглянули журнали на помилки (мс). */
  lastErrorsAt?: number;
  /** Останній коміт main, якого ще немає в deploys.log: коли вперше побачили і чи вже тривожили. */
  pendingMain?: { sha: string; seenAt: number; alerted: boolean };
}

export function emptyState(): BotState {
  return { updateOffset: 0, alerts: {} };
}

export async function loadState(file: string): Promise<BotState> {
  try {
    const raw = JSON.parse(await fs.readFile(file, 'utf8')) as Partial<BotState>;
    return { ...emptyState(), ...raw, alerts: { ...(raw.alerts ?? {}) } };
  } catch {
    return emptyState();
  }
}

/** Атомарний запис: tmp + rename, щоб обрив посередині не зіпсував файл. */
export async function saveState(file: string, state: BotState): Promise<void> {
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), { mode: 0o600 });
  await fs.rename(tmp, file);
}

/** Чи можна слати алерт цього типу (антиспам), і якщо так — позначити надісланим. */
export function alertAllowed(state: BotState, type: string, now: number, cooldownMs: number): boolean {
  const last = state.alerts[type] ? Date.parse(state.alerts[type]) : 0;
  if (now - last < cooldownMs) return false;
  state.alerts[type] = new Date(now).toISOString();
  return true;
}
