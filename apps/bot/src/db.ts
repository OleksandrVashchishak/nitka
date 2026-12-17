// Читання бази через роль fata_bot (лише SELECT).
import { Pool, types } from 'pg';
import type { Funnel, PeriodCounts, SourceRow, Totals } from './stats';

// Prisma пише DateTime у `timestamp without time zone` як UTC. Читаємо так само.
types.setTypeParser(1114, (s: string) => new Date(s.replace(' ', 'T') + 'Z'));

export function createPool(url: string): Pool {
  // Сесія в UTC: порівняння timestamp-колонок з $n::timestamptz тоді коректне.
  const pool = new Pool({
    connectionString: url,
    max: 3,
    idleTimeoutMillis: 60_000,
    statement_timeout: 10_000,
    options: '-c timezone=UTC',
  });
  pool.on('error', (e) => console.error('[db] pool error:', e.message));
  return pool;
}

const iso = (d: Date) => d.toISOString();

export async function periodCounts(
  db: Pool,
  from: Date,
  to: Date,
  dayFrom: string,
  dayToExcl: string,
): Promise<PeriodCounts> {
  const { rows } = await db.query(
    `
    SELECT
      (SELECT count(*) FROM users WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz)::int AS users,
      (SELECT count(*) FROM users WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz
         AND google_id IS NOT NULL)::int AS users_google,
      (SELECT count(*) FROM weddings w JOIN users u ON u.id = w.user_id
         WHERE u.created_at >= $1::timestamptz AND u.created_at < $2::timestamptz)::int AS weddings,
      (SELECT count(*) FROM guests WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz)::int AS guests,
      (SELECT count(*) FROM wedding_websites WHERE published
         AND published_at >= $1::timestamptz AND published_at < $2::timestamptz)::int AS sites,
      (SELECT count(DISTINCT user_id) FROM user_activity_days WHERE day >= $3::date AND day < $4::date)::int AS active,
      (SELECT count(*) FROM contact_messages WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz)::int AS contacts
  `,
    [iso(from), iso(to), dayFrom, dayToExcl],
  );
  const r = rows[0];
  return {
    users: r.users,
    usersGoogle: r.users_google,
    weddings: r.weddings,
    guests: r.guests,
    sitesPublished: r.sites,
    active: r.active,
    contacts: r.contacts,
  };
}

export async function totals(db: Pool): Promise<Totals> {
  const { rows } = await db.query(`
    SELECT
      (SELECT count(*) FROM users)::int AS users,
      (SELECT count(*) FROM weddings)::int AS weddings,
      (SELECT count(*) FROM guests)::int AS guests,
      (SELECT count(*) FROM wedding_websites WHERE published)::int AS sites,
      (SELECT count(*) FROM contact_messages)::int AS contacts
  `);
  const r = rows[0];
  return { users: r.users, weddings: r.weddings, guests: r.guests, sitesPublished: r.sites, contacts: r.contacts };
}

export async function funnel(db: Pool, since: Date): Promise<Funnel> {
  const { rows } = await db.query(
    `
    WITH c AS (
      SELECT u.id, u.email_verified_at, u.google_id, w.id AS wid
      FROM users u LEFT JOIN weddings w ON w.user_id = u.id
      WHERE u.created_at >= $1::timestamptz
    )
    SELECT
      count(*)::int AS registered,
      count(*) FILTER (WHERE email_verified_at IS NOT NULL OR google_id IS NOT NULL)::int AS verified,
      count(*) FILTER (WHERE wid IS NOT NULL)::int AS with_wedding,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM guests g WHERE g.wedding_id = c.wid))::int AS with_guest,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM wedding_websites s WHERE s.wedding_id = c.wid))::int AS with_site,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM wedding_websites s WHERE s.wedding_id = c.wid AND s.published))::int AS published
    FROM c
  `,
    [iso(since)],
  );
  const r = rows[0];
  return {
    registered: r.registered,
    verified: r.verified,
    withWedding: r.with_wedding,
    withGuest: r.with_guest,
    withSite: r.with_site,
    published: r.published,
  };
}

export async function sources(db: Pool, since: Date): Promise<SourceRow[]> {
  const { rows } = await db.query(
    `
    SELECT coalesce(nullif(w.referral_source, ''), 'не вказано') AS source, count(*)::int AS count
    FROM weddings w JOIN users u ON u.id = w.user_id
    WHERE u.created_at >= $1::timestamptz
    GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10
  `,
    [iso(since)],
  );
  return rows.map((r) => ({ source: r.source, count: r.count }));
}

// ---------- Нові події (для миттєвих сповіщень) ----------

export interface NewUser {
  id: string;
  name: string;
  email: string;
  google: boolean;
  createdAt: Date;
  number: number;
}

export async function newUsers(db: Pool, after: Date): Promise<NewUser[]> {
  const { rows } = await db.query(
    `
    SELECT u.id, u.name, u.email, (u.google_id IS NOT NULL) AS google, u.created_at,
      (SELECT count(*) FROM users u2 WHERE u2.created_at <= u.created_at)::int AS number
    FROM users u WHERE u.created_at > $1::timestamptz
    ORDER BY u.created_at LIMIT 20
  `,
    [iso(after)],
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    google: r.google,
    createdAt: r.created_at,
    number: r.number,
  }));
}

export interface NewContact {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: Date;
}

export async function newContacts(db: Pool, after: Date): Promise<NewContact[]> {
  const { rows } = await db.query(
    `SELECT id, name, email, left(message, 400) AS message, created_at FROM contact_messages
     WHERE created_at > $1::timestamptz ORDER BY created_at LIMIT 20`,
    [iso(after)],
  );
  return rows.map((r) => ({ id: r.id, name: r.name, email: r.email, message: r.message, createdAt: r.created_at }));
}

export interface NewSite {
  slug: string;
  publishedAt: Date;
}

export async function newSites(db: Pool, after: Date): Promise<NewSite[]> {
  const { rows } = await db.query(
    `SELECT slug, published_at FROM wedding_websites
     WHERE published AND published_at > $1::timestamptz ORDER BY published_at LIMIT 20`,
    [iso(after)],
  );
  return rows.map((r) => ({ slug: r.slug, publishedAt: r.published_at }));
}
