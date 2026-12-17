// Читання бази через роль fata_bot (лише SELECT).
import { Pool, types } from 'pg';
import type { Funnel, PeriodCounts, SourceRow, Totals } from './stats';

// Prisma пише DateTime у `timestamp without time zone` як UTC. Читаємо так само.
types.setTypeParser(1114, (s: string) => new Date(s.replace(' ', 'T') + 'Z'));
// date — лишаємо рядком 'YYYY-MM-DD', без зсуву часового поясу.
types.setTypeParser(1082, (s: string) => s);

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
      (SELECT count(*) FROM contact_messages WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz)::int AS contacts,
      (SELECT count(*) FROM push_devices WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz)::int AS app,
      (SELECT count(*) FROM push_devices WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz
         AND lower(platform) = 'ios')::int AS app_ios,
      (SELECT count(*) FROM push_devices WHERE created_at >= $1::timestamptz AND created_at < $2::timestamptz
         AND lower(platform) = 'android')::int AS app_android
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
    appDevices: r.app,
    appIos: r.app_ios,
    appAndroid: r.app_android,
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

// ---------- Продукт ----------

export async function rsvpSince(db: Pool, since: Date): Promise<Record<string, number>> {
  const { rows } = await db.query(
    `SELECT rsvp_status::text AS status, count(*)::int AS n FROM guests
     WHERE responded_at >= $1::timestamptz GROUP BY 1`,
    [iso(since)],
  );
  const res: Record<string, number> = {};
  for (const r of rows) res[r.status] = r.n;
  return res;
}

export interface SleepingUser {
  name: string;
  email: string;
  lastDay: string;
}

/** Зареєструвались за 60 днів, були активні, але не заходили 7+ днів. */
export async function sleepingUsers(db: Pool, today: string): Promise<{ total: number; list: SleepingUser[] }> {
  const { rows } = await db.query(
    `
    SELECT u.name, u.email, max(a.day) AS last_day, count(*) OVER ()::int AS total
    FROM users u JOIN user_activity_days a ON a.user_id = u.id
    WHERE u.created_at >= now() - interval '60 days' AND u.role::text <> 'ADMIN' AND NOT u.blocked
    GROUP BY u.id, u.name, u.email
    HAVING max(a.day) <= $1::date - 7
    ORDER BY max(a.day) DESC LIMIT 10
  `,
    [today],
  );
  return {
    total: rows[0]?.total ?? 0,
    list: rows.map((r) => ({ name: r.name, email: r.email, lastDay: r.last_day })),
  };
}

export interface AppStats {
  ios: number;
  android: number;
  other: number;
  users: number;
}

export async function appStats(db: Pool): Promise<AppStats> {
  const { rows } = await db.query(`
    SELECT
      count(*) FILTER (WHERE lower(platform) = 'ios')::int AS ios,
      count(*) FILTER (WHERE lower(platform) = 'android')::int AS android,
      count(*) FILTER (WHERE lower(platform) NOT IN ('ios', 'android'))::int AS other,
      count(DISTINCT user_id)::int AS users
    FROM push_devices
  `);
  const r = rows[0];
  return { ios: r.ios, android: r.android, other: r.other, users: r.users };
}

// ---------- Пошук юзера (/user) ----------

export interface UserCard {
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

/** Екранування % і _ для ILIKE. */
export function likePattern(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export async function findUsers(db: Pool, query: string): Promise<{ total: number; users: UserCard[] }> {
  const { rows } = await db.query(
    `
    SELECT u.name, u.email, u.role::text AS role, (u.google_id IS NOT NULL) AS google,
      (u.email_verified_at IS NOT NULL) AS verified, u.blocked, u.created_at, u.last_login_at,
      (ow.id IS NULL AND m.wedding_id IS NOT NULL) AS member,
      w.date AS wdate, w.city,
      (SELECT count(*) FROM guests g WHERE g.wedding_id = w.id)::int AS guests,
      (SELECT count(*) FROM guests g WHERE g.wedding_id = w.id AND g.rsvp_status::text = 'YES')::int AS guests_yes,
      s.slug, coalesce(s.published, false) AS published,
      (SELECT max(day) FROM user_activity_days a WHERE a.user_id = u.id) AS last_day,
      (SELECT count(*) FROM user_activity_days a WHERE a.user_id = u.id)::int AS active_days,
      (SELECT count(*) FROM contact_messages c WHERE lower(c.email) = lower(u.email))::int AS contacts,
      (SELECT count(*) FROM push_devices p WHERE p.user_id = u.id)::int AS devices,
      count(*) OVER ()::int AS total
    FROM users u
    LEFT JOIN weddings ow ON ow.user_id = u.id
    LEFT JOIN wedding_members m ON m.user_id = u.id
    LEFT JOIN weddings w ON w.id = coalesce(ow.id, m.wedding_id)
    LEFT JOIN wedding_websites s ON s.wedding_id = w.id
    WHERE u.email ILIKE $1 OR u.name ILIKE $1
    ORDER BY u.created_at DESC
    LIMIT 5
  `,
    [likePattern(query)],
  );
  return {
    total: rows[0]?.total ?? 0,
    users: rows.map((r) => ({
      name: r.name,
      email: r.email,
      role: r.role,
      google: r.google,
      verified: r.verified,
      blocked: r.blocked,
      createdAt: r.created_at,
      lastLoginAt: r.last_login_at,
      member: r.member,
      weddingDate: r.wdate,
      city: r.city,
      guests: r.guests,
      guestsYes: r.guests_yes,
      slug: r.slug,
      published: r.published,
      lastDay: r.last_day,
      activeDays: r.active_days,
      contacts: r.contacts,
      devices: r.devices,
    })),
  };
}
