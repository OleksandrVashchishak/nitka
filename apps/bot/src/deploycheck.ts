// Чи доїхав останній коміт main на прод. Ловить збої, про які deploy.sh повідомити не може:
// GitHub Actions не запустився, не достукався по SSH, деплой обірвався по таймауту.
// Бот тримає власне легке дзеркало (bare, без файлів) і не чіпає /srv/fata/repo, щоб не заважати деплою.
import { promises as fs } from 'node:fs';
import { run } from './system';

/** Ті самі шляхи, що в paths-ignore у .github/workflows/deploy-vps.yml — вони деплой не запускають. */
const IGNORED = [/^docs\//, /\.md$/i, /^apps\/mobile\//, /^\.cursor\//, /^\.claude\//];

export function deployable(files: string[]): boolean {
  return files.some((f) => f.trim() && !IGNORED.some((r) => r.test(f.trim())));
}

/** Чи є коміт (повний sha) серед уже спробуваних деплоїв (короткі sha з deploys.log). */
export function wasAttempted(head: string, deployedShas: string[]): boolean {
  return deployedShas.some((s) => s.length >= 7 && head.startsWith(s));
}

export interface MainHead {
  sha: string;
  subject: string;
  /** Чи змінює щось, що деплоїться, відносно останнього спробуваного деплою. */
  deployable: boolean;
}

async function git(mirror: string, args: string[], timeoutMs = 60_000) {
  return run('git', ['-C', mirror, ...args], timeoutMs);
}

export async function fetchMain(repoDir: string, mirror: string, lastDeployedSha?: string): Promise<MainHead | null> {
  const exists = await fs.stat(mirror).then(
    () => true,
    () => false,
  );
  if (!exists) {
    const url = (await run('git', ['-C', repoDir, 'remote', 'get-url', 'origin'])).out.trim();
    if (!url) return null;
    const c = await run('git', ['clone', '-q', '--bare', '--filter=blob:none', url, mirror], 180_000);
    if (c.code !== 0) return null;
  }
  const f = await git(mirror, ['fetch', '-q', '--filter=blob:none', 'origin', '+refs/heads/main:refs/heads/main']);
  if (f.code !== 0) return null;
  const sha = (await git(mirror, ['rev-parse', 'main'])).out.trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) return null;
  const subject = (await git(mirror, ['log', '-1', '--format=%s', 'main'])).out.trim();
  let isDeployable = true;
  if (lastDeployedSha) {
    const d = await git(mirror, ['diff', '--no-renames', '--name-only', lastDeployedSha, sha]);
    if (d.code === 0) isDeployable = deployable(d.out.split('\n'));
  }
  return { sha, subject, deployable: isDeployable };
}
