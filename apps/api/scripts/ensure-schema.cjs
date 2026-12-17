#!/usr/bin/env node
/**
 * Idempotent schema patches at API start (no prisma CLI).
 */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const STATEMENTS = [
  // Підтвердження email: існуючих користувачів вважаємо підтвердженими (один раз, при створенні колонки).
  `DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'email_verified_at'
  ) THEN
    ALTER TABLE users ADD COLUMN email_verified_at TIMESTAMP(3);
    UPDATE users SET email_verified_at = created_at;
  END IF;
END $$`,

  `DO $$ BEGIN
  CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS status "TaskStatus"`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date TIMESTAMP(3)`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_reminded_at TIMESTAMP(3)`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_custom BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS assignee TEXT`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS template_id TEXT`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS source TEXT`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS is_urgent BOOLEAN NOT NULL DEFAULT false`,

  `DO $$ BEGIN
  CREATE TYPE "ContentKind" AS ENUM ('ARTICLE', 'GUIDE', 'LANDING');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `DO $$ BEGIN
  CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `CREATE TABLE IF NOT EXISTS content_topics (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'spark',
  cover_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
)`,

  `CREATE UNIQUE INDEX IF NOT EXISTS content_topics_slug_key ON content_topics(slug)`,

  `CREATE TABLE IF NOT EXISTS content_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  kind "ContentKind" NOT NULL DEFAULT 'ARTICLE',
  status "ContentStatus" NOT NULL DEFAULT 'DRAFT',
  body JSONB NOT NULL DEFAULT '{}',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  og_image_url TEXT,
  city TEXT,
  featured BOOLEAN NOT NULL DEFAULT false,
  topic_id TEXT NOT NULL,
  author_id TEXT,
  published_at TIMESTAMP(3),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,

  `CREATE UNIQUE INDEX IF NOT EXISTS content_posts_slug_key ON content_posts(slug)`,
  `CREATE INDEX IF NOT EXISTS content_posts_status_published_at_idx ON content_posts(status, published_at)`,
  `CREATE INDEX IF NOT EXISTS content_posts_topic_id_status_idx ON content_posts(topic_id, status)`,

  // --- Couple planning (weddings / members / guests / budget) ---
  `DO $$ BEGIN
  CREATE TYPE "WeddingMemberRole" AS ENUM ('OWNER', 'PARTNER');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `DO $$ BEGIN
  CREATE TYPE "RsvpStatus" AS ENUM ('PENDING', 'YES', 'NO', 'MAYBE');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `DO $$ BEGIN
  CREATE TYPE "GuestSide" AS ENUM ('BRIDE', 'GROOM', 'BOTH', 'OTHER');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS partner_one_name TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS partner_two_name TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS couple_photo_url TEXT`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS planning_stage TEXT NOT NULL DEFAULT 'EXPLORING'`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS city_undecided BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS guests_undecided BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS day_plan JSONB`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS vendor_plan JSONB`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS seating_draft JSONB`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS seating_plan JSONB`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS inspiration_boards JSONB`,

  `CREATE TABLE IF NOT EXISTS wedding_members (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role "WeddingMemberRole" NOT NULL DEFAULT 'PARTNER',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_members_user_id_key ON wedding_members(user_id)`,
  `CREATE INDEX IF NOT EXISTS wedding_members_wedding_id_idx ON wedding_members(wedding_id)`,

  `CREATE TABLE IF NOT EXISTS wedding_invites (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  token TEXT NOT NULL,
  expires_at TIMESTAMP(3) NOT NULL,
  accepted_at TIMESTAMP(3),
  accepted_by TEXT,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_invites_token_key ON wedding_invites(token)`,
  `CREATE INDEX IF NOT EXISTS wedding_invites_wedding_id_idx ON wedding_invites(wedding_id)`,

  `CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  side "GuestSide" NOT NULL DEFAULT 'BOTH',
  rsvp_status "RsvpStatus" NOT NULL DEFAULT 'PENDING',
  plus_one BOOLEAN NOT NULL DEFAULT false,
  plus_one_name TEXT,
  plus_one_attending BOOLEAN,
  allergies TEXT,
  table_label TEXT,
  notes TEXT,
  invite_token TEXT NOT NULL,
  responded_at TIMESTAMP(3),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  // Сторона гостя необов'язкова: порожня, поки її не обрали (раніше мовчки ставилось BOTH).
  `ALTER TABLE guests ALTER COLUMN side DROP NOT NULL`,
  `ALTER TABLE guests ALTER COLUMN side DROP DEFAULT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS guests_invite_token_key ON guests(invite_token)`,
  `CREATE INDEX IF NOT EXISTS guests_wedding_id_idx ON guests(wedding_id)`,

  `CREATE TABLE IF NOT EXISTS budget_items (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  estimated INTEGER NOT NULL DEFAULT 0,
  actual INTEGER NOT NULL DEFAULT 0,
  paid BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE INDEX IF NOT EXISTS budget_items_wedding_id_idx ON budget_items(wedding_id)`,
  `ALTER TABLE budget_items ADD COLUMN IF NOT EXISTS external_vendor_id TEXT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS budget_items_external_vendor_id_key ON budget_items(external_vendor_id)`,

  `CREATE TABLE IF NOT EXISTS wedding_websites (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  template_id TEXT NOT NULL DEFAULT 'classic',
  published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMP(3),
  content JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `ALTER TABLE wedding_websites ADD COLUMN IF NOT EXISTS published_at TIMESTAMP(3)`,
  // Legacy rows were always created published=true; stamp once so unpublish ≠ draft.
  `DO $$
BEGIN
  IF to_regclass('public._schema_patches') IS NULL THEN
    CREATE TABLE _schema_patches (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM _schema_patches WHERE id = 'wedding_websites_published_at_v1'
  ) THEN
    UPDATE wedding_websites
    SET published_at = COALESCE(updated_at, created_at, NOW())
    WHERE published_at IS NULL;
    INSERT INTO _schema_patches (id) VALUES ('wedding_websites_published_at_v1');
  END IF;
END $$`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_websites_wedding_id_key ON wedding_websites(wedding_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_websites_slug_key ON wedding_websites(slug)`,

  `CREATE TABLE IF NOT EXISTS wedding_invitations (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  template_id TEXT NOT NULL DEFAULT 'sage-linen',
  content JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS wedding_invitations_wedding_id_key ON wedding_invitations(wedding_id)`,

  // --- Drop legacy content marketplace field ---
  `ALTER TABLE content_posts DROP COLUMN IF EXISTS vendor_category_slug`,

  // --- Drop legacy marketplace tables (idempotent) ---
  `DROP TABLE IF EXISTS request_messages`,
  `DROP TABLE IF EXISTS requests`,
  `DROP TABLE IF EXISTS favorites`,
  `DROP TABLE IF EXISTS reviews`,
  `DROP TABLE IF EXISTS vendor_views`,
  `DROP TABLE IF EXISTS vendor_faqs`,
  `DROP TABLE IF EXISTS vendor_team_members`,
  `DROP TABLE IF EXISTS vendor_packages`,
  `DROP TABLE IF EXISTS vendor_photos`,
  `DROP TABLE IF EXISTS vendors`,
  `DROP TABLE IF EXISTS categories`,

  `DO $$ BEGIN
  DROP TYPE IF EXISTS "VendorStatus";
EXCEPTION WHEN dependent_objects_still_exist THEN null;
END $$`,

  `DO $$ BEGIN
  DROP TYPE IF EXISTS "RequestStatus";
EXCEPTION WHEN dependent_objects_still_exist THEN null;
END $$`,

  // --- Shrink Role enum: ADMIN/VENDOR → COUPLE, then drop dead values ---
  `UPDATE users SET role = 'COUPLE' WHERE role::text IN ('ADMIN', 'VENDOR')`,
  `DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'Role' AND e.enumlabel IN ('ADMIN', 'VENDOR')
  ) THEN
    ALTER TYPE "Role" RENAME TO "Role_old";
    CREATE TYPE "Role" AS ENUM ('GUEST', 'COUPLE');
    ALTER TABLE users ALTER COLUMN role DROP DEFAULT;
    ALTER TABLE users
      ALTER COLUMN role TYPE "Role"
      USING role::text::"Role";
    ALTER TABLE users ALTER COLUMN role SET DEFAULT 'COUPLE'::"Role";
    DROP TYPE "Role_old";
  END IF;
END $$`,

  // --- Notification preferences on users ---
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_guest_rsvp BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_upcoming_payments BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_task_deadlines BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_partner_changes BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_push BOOLEAN NOT NULL DEFAULT true`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_email BOOLEAN NOT NULL DEFAULT true`,

  // --- Superadmin analytics ---
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP(3)`,

  `CREATE TABLE IF NOT EXISTS admin_user_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE INDEX IF NOT EXISTS admin_user_notes_user_id_idx ON admin_user_notes(user_id)`,

  // --- Day plan sharing ---
  `DO $$ BEGIN
  CREATE TYPE "DayPlanShareAccess" AS ENUM ('VIEW', 'EDIT');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,

  `CREATE TABLE IF NOT EXISTS day_plan_shares (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL,
  token TEXT NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS day_plan_shares_wedding_id_key ON day_plan_shares(wedding_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS day_plan_shares_token_key ON day_plan_shares(token)`,

  `CREATE TABLE IF NOT EXISTS day_plan_share_grants (
  id TEXT PRIMARY KEY,
  share_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  access "DayPlanShareAccess" NOT NULL DEFAULT 'VIEW',
  user_id TEXT,
  invite_token TEXT NOT NULL,
  accepted_at TIMESTAMP(3),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS day_plan_share_grants_share_id_email_key ON day_plan_share_grants(share_id, email)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS day_plan_share_grants_invite_token_key ON day_plan_share_grants(invite_token)`,
  `CREATE INDEX IF NOT EXISTS day_plan_share_grants_user_id_idx ON day_plan_share_grants(user_id)`,
  `CREATE INDEX IF NOT EXISTS day_plan_share_grants_share_id_idx ON day_plan_share_grants(share_id)`,

  // --- Contact form («Напишіть нам») ---
  `CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  read_at TIMESTAMP(3),
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE INDEX IF NOT EXISTS contact_messages_created_at_idx ON contact_messages(created_at)`,

  // --- Contact message workflow (status + reply) ---
  `DO $$ BEGIN
  CREATE TYPE "ContactStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN null;
END $$`,
  `ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS status "ContactStatus" NOT NULL DEFAULT 'NEW'`,
  `ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS reply_body TEXT`,
  `ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS replied_at TIMESTAMP(3)`,

  // --- Admin moderation of couple websites ---
  `ALTER TABLE wedding_websites ADD COLUMN IF NOT EXISTS admin_hidden BOOLEAN NOT NULL DEFAULT false`,

  // --- Daily activity (dynamics + cohorts) ---
  // Сповіщення (notifications-spec.md)
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_settings JSONB`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS notif_emailed_at TIMESTAMP(3)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS gender TEXT`,
  // Вхід через Google
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS google_id TEXT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_google_id_key ON users(google_id)`,
  // Sign in with Apple
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_id TEXT`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_apple_id_key ON users(apple_id)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS apple_refresh_token TEXT`,
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS date_undecided BOOLEAN NOT NULL DEFAULT false`,
  // «Як ви дізналися про нас» з онбордингу реєстрації (статистика в адмінці)
  `ALTER TABLE weddings ADD COLUMN IF NOT EXISTS referral_source TEXT`,
  `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP`,
  `CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  wedding_id TEXT NOT NULL REFERENCES weddings(id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  dedup_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  payload JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP(3),
  resolved_at TIMESTAMP(3),
  reminder_no INTEGER
)`,
  `CREATE INDEX IF NOT EXISTS notifications_recipient_id_updated_at_idx ON notifications(recipient_id, updated_at)`,
  `CREATE INDEX IF NOT EXISTS notifications_recipient_id_dedup_key_idx ON notifications(recipient_id, dedup_key)`,
  `CREATE INDEX IF NOT EXISTS notifications_wedding_id_type_idx ON notifications(wedding_id, type)`,
  `CREATE TABLE IF NOT EXISTS notification_job_runs (
  day DATE PRIMARY KEY,
  started_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE TABLE IF NOT EXISTS user_activity_days (
  user_id TEXT NOT NULL,
  day DATE NOT NULL,
  PRIMARY KEY (user_id, day)
)`,
  `CREATE INDEX IF NOT EXISTS user_activity_days_day_idx ON user_activity_days(day)`,
  // Seed history once from the only data we had: last login.
  `DO $$
BEGIN
  IF to_regclass('public._schema_patches') IS NULL THEN
    CREATE TABLE _schema_patches (
      id TEXT PRIMARY KEY,
      applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM _schema_patches WHERE id = 'user_activity_days_seed_v1'
  ) THEN
    INSERT INTO user_activity_days (user_id, day)
    SELECT id, last_login_at::date FROM users WHERE last_login_at IS NOT NULL
    ON CONFLICT DO NOTHING;
    INSERT INTO _schema_patches (id) VALUES ('user_activity_days_seed_v1');
  END IF;
END $$`,
];

/**
 * Порожня база (новий сервер): створюємо повну схему з base-schema.sql.
 * Файл — `prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script`;
 * перегенеруй його, коли міняєш schema.prisma.
 */
async function bootstrapEmptyDb(prisma) {
  const rows = await prisma.$queryRawUnsafe(`SELECT to_regclass('public.users') IS NOT NULL AS exists`);
  if (rows[0]?.exists) return;
  console.log('[ensure-schema] empty database → applying base-schema.sql');
  const sql = fs.readFileSync(path.join(__dirname, 'base-schema.sql'), 'utf8');
  const statements = sql
    .split(/;\s*$/m)
    .map((s) => s.replace(/^\s*--.*$/gm, '').trim())
    .filter(Boolean);
  // Частину об'єктів могли вже створити патчі нижче (попередні запуски) — «already exists» пропускаємо.
  const ALREADY_EXISTS = ['42710', '42P07', '42701', '42P06', '42P16'];
  let applied = 0;
  let skipped = 0;
  for (const s of statements) {
    try {
      await prisma.$executeRawUnsafe(s);
      applied += 1;
    } catch (err) {
      const code = err.meta?.code ?? '';
      if (!ALREADY_EXISTS.includes(code) && !/already exists/i.test(err.message ?? '')) throw err;
      skipped += 1;
    }
  }
  console.log(`[ensure-schema] base schema: applied=${applied} skipped(existing)=${skipped}`);
}

async function main() {
  const prisma = new PrismaClient();
  let ok = 0;
  let fail = 0;
  try {
    await bootstrapEmptyDb(prisma);
    for (const sql of STATEMENTS) {
      const label = sql.replace(/\s+/g, ' ').slice(0, 72);
      try {
        await prisma.$executeRawUnsafe(sql);
        ok += 1;
        console.log('[ensure-schema] ok:', label);
      } catch (err) {
        fail += 1;
        console.warn('[ensure-schema] fail:', label, '→', err.message?.slice(0, 180));
      }
    }
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
  console.log(`[ensure-schema] done ok=${ok} fail=${fail}`);
}

main().catch((err) => {
  console.error('[ensure-schema] crashed', err);
  process.exit(1);
});
