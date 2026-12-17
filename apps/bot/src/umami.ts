// Відвідування з бази Umami (stats.fatastudio.com). Лише читання тією ж роллю fata_bot.
// Якщо бази немає чи вона недоступна — функції повертають null, і звіти просто без цих рядків.
import { Pool } from 'pg';

export interface Visits {
  visitors: number;
  visits: number;
  pageviews: number;
}

export interface Referrer {
  source: string;
  visitors: number;
}

export interface SiteViews {
  slug: string;
  visitors: number;
  views: number;
}

const iso = (d: Date) => d.toISOString();

export class Umami {
  private websiteId: string | null = null;

  constructor(
    private readonly pool: Pool | null,
    private readonly domain: string,
  ) {}

  static create(url: string | undefined, domain: string): Umami {
    if (!url) return new Umami(null, domain);
    const pool = new Pool({ connectionString: url, max: 2, idleTimeoutMillis: 60_000, statement_timeout: 10_000 });
    pool.on('error', (e) => console.error('[umami] pool error:', e.message));
    return new Umami(pool, domain);
  }

  private async site(): Promise<string | null> {
    if (!this.pool) return null;
    if (this.websiteId) return this.websiteId;
    const { rows } = await this.pool.query(
      `SELECT website_id FROM website WHERE domain = $1 AND deleted_at IS NULL ORDER BY created_at LIMIT 1`,
      [this.domain],
    );
    this.websiteId = rows[0]?.website_id ?? null;
    return this.websiteId;
  }

  private async safe<T>(fn: (site: string, pool: Pool) => Promise<T>): Promise<T | null> {
    try {
      const site = await this.site();
      if (!site || !this.pool) return null;
      return await fn(site, this.pool);
    } catch (e) {
      console.error('[umami]', e instanceof Error ? e.message : e);
      return null;
    }
  }

  visits(from: Date, to: Date): Promise<Visits | null> {
    return this.safe(async (site, pool) => {
      const { rows } = await pool.query(
        `SELECT count(DISTINCT session_id)::int AS visitors, count(DISTINCT visit_id)::int AS visits,
                count(*) FILTER (WHERE event_type = 1)::int AS pageviews
         FROM website_event WHERE website_id = $1 AND created_at >= $2::timestamptz AND created_at < $3::timestamptz`,
        [site, iso(from), iso(to)],
      );
      return rows[0] as Visits;
    });
  }

  /** Звідки переходять: домен реферера або utm_source; свій домен і прямі заходи — окремо. */
  referrers(since: Date, limit = 8): Promise<Referrer[] | null> {
    return this.safe(async (site, pool) => {
      const { rows } = await pool.query(
        `
        WITH first_event AS (
          SELECT DISTINCT ON (visit_id) visit_id, session_id,
            coalesce(nullif(utm_source, ''), nullif(referrer_domain, '')) AS src
          FROM website_event
          WHERE website_id = $1 AND created_at >= $2::timestamptz
          ORDER BY visit_id, created_at
        )
        SELECT CASE WHEN src IS NULL OR src ILIKE '%' || $3 THEN 'напряму / закладки' ELSE lower(src) END AS source,
               count(DISTINCT session_id)::int AS visitors
        FROM first_event GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT $4
      `,
        [site, iso(since), this.domain, limit],
      );
      return rows as Referrer[];
    });
  }

  /** Які сайти-запрошення /w/<slug> відкривають. */
  sites(since: Date, limit = 5): Promise<SiteViews[] | null> {
    return this.safe(async (site, pool) => {
      const { rows } = await pool.query(
        `SELECT split_part(url_path, '/', 3) AS slug, count(DISTINCT session_id)::int AS visitors, count(*)::int AS views
         FROM website_event
         WHERE website_id = $1 AND created_at >= $2::timestamptz AND event_type = 1 AND url_path LIKE '/w/%'
         GROUP BY 1 HAVING split_part(url_path, '/', 3) <> '' ORDER BY 2 DESC, 3 DESC LIMIT $3`,
        [site, iso(since), limit],
      );
      return rows as SiteViews[];
    });
  }

  async end() {
    await this.pool?.end().catch(() => undefined);
  }
}
