// Помилки API і вебу з journald — для щогодинного зведення.
import { run } from './system';

export interface ErrorGroup {
  text: string;
  count: number;
}

/** Шум, який не означає поломки (старі вкладки після деплою тощо). */
const NOISE = [/Failed to find Server Action/i];

/**
 * API (NestJS): `[Nest] 123  - 12/17/2026, 7:48:00 PM   ERROR [ExceptionsHandler] повідомлення`.
 * Веб (Next.js): `⨯ ...`, `Error: ...`, `TypeError: ...` (рядки стека `at ...` пропускаємо).
 */
export function extractErrors(lines: string[], kind: 'api' | 'web'): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || NOISE.some((r) => r.test(line))) continue;
    if (kind === 'api') {
      const m = /\bERROR\b\s+\[([^\]]+)\]\s*(.*)$/.exec(line);
      if (m) out.push(`[${m[1]}] ${m[2]}`.trim());
    } else {
      if (/^at\s/.test(line) || /^\[cause\]/.test(line)) continue;
      const m = /^(?:⨯\s*)?((?:\w*Error|Error)(?: \[\w+\])?:\s.*)$/.exec(line) ?? /^⨯\s+(.*)$/.exec(line);
      if (m) out.push(m[1]);
    }
  }
  return out;
}

/** Групування однакових помилок (без чисел, id і часу, щоб схожі злиплись). */
export function groupErrors(messages: string[], limit = 3): { total: number; top: ErrorGroup[] } {
  const map = new Map<string, ErrorGroup>();
  for (const msg of messages) {
    const key = msg
      .replace(/\b[0-9a-f]{8,}\b/gi, '…')
      .replace(/\d+/g, '#')
      .slice(0, 160);
    const g = map.get(key);
    if (g) g.count++;
    else map.set(key, { text: msg.slice(0, 200), count: 1 });
  }
  const top = [...map.values()].sort((a, b) => b.count - a.count).slice(0, limit);
  return { total: messages.length, top };
}

export async function journalSince(unit: string, sinceMs: number): Promise<string[]> {
  const { out } = await run(
    'journalctl',
    ['-u', unit, '--since', `@${Math.floor(sinceMs / 1000)}`, '--no-pager', '-o', 'cat'],
    15_000,
  );
  return out.split('\n');
}
