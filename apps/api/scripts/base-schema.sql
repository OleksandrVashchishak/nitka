-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('GUEST', 'COUPLE');

-- CreateEnum
CREATE TYPE "RsvpStatus" AS ENUM ('PENDING', 'YES', 'NO', 'MAYBE');

-- CreateEnum
CREATE TYPE "GuestSide" AS ENUM ('BRIDE', 'GROOM', 'BOTH', 'OTHER');

-- CreateEnum
CREATE TYPE "VendorPipelineStage" AS ENUM ('SAVED', 'CONTACTED', 'MET', 'COMPARED', 'CHOSEN');

-- CreateEnum
CREATE TYPE "DayPlanShareAccess" AS ENUM ('VIEW', 'EDIT');

-- CreateEnum
CREATE TYPE "WeddingMemberRole" AS ENUM ('OWNER', 'PARTNER');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "ContentKind" AS ENUM ('ARTICLE', 'GUIDE', 'LANDING');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'CLOSED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'COUPLE',
    "blocked" BOOLEAN NOT NULL DEFAULT false,
    "refresh_token_hash" TEXT,
    "email_verified_at" TIMESTAMP(3),
    "notif_guest_rsvp" BOOLEAN NOT NULL DEFAULT true,
    "notif_upcoming_payments" BOOLEAN NOT NULL DEFAULT false,
    "notif_task_deadlines" BOOLEAN NOT NULL DEFAULT false,
    "notif_partner_changes" BOOLEAN NOT NULL DEFAULT false,
    "notif_push" BOOLEAN NOT NULL DEFAULT true,
    "notif_email" BOOLEAN NOT NULL DEFAULT true,
    "notif_emailed_at" TIMESTAMP(3),
    "notif_settings" JSONB,
    "gender" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_activity_days" (
    "user_id" TEXT NOT NULL,
    "day" DATE NOT NULL,

    CONSTRAINT "user_activity_days_pkey" PRIMARY KEY ("user_id","day")
);

-- CreateTable
CREATE TABLE "admin_user_notes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_user_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "recipient_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "dedup_key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMP(3),
    "resolved_at" TIMESTAMP(3),
    "reminder_no" INTEGER,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_job_runs" (
    "day" DATE NOT NULL,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_job_runs_pkey" PRIMARY KEY ("day")
);

-- CreateTable
CREATE TABLE "push_devices" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "platform" TEXT NOT NULL DEFAULT 'unknown',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "external_vendors" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "phone" TEXT,
    "website" TEXT,
    "quoted_price" INTEGER,
    "notes" TEXT,
    "stage" "VendorPipelineStage" NOT NULL DEFAULT 'SAVED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "external_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weddings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "city" TEXT NOT NULL,
    "guests" INTEGER NOT NULL,
    "budget" INTEGER NOT NULL,
    "partner_one_name" TEXT NOT NULL DEFAULT '',
    "partner_two_name" TEXT NOT NULL DEFAULT '',
    "couple_photo_url" TEXT,
    "planning_stage" TEXT NOT NULL DEFAULT 'EXPLORING',
    "city_undecided" BOOLEAN NOT NULL DEFAULT false,
    "guests_undecided" BOOLEAN NOT NULL DEFAULT false,
    "date_undecided" BOOLEAN NOT NULL DEFAULT false,
    "referral_source" TEXT,
    "day_plan" JSONB,
    "vendor_plan" JSONB,
    "seating_draft" JSONB,
    "seating_plan" JSONB,
    "inspiration_boards" JSONB,

    CONSTRAINT "weddings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "day_plan_shares" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "day_plan_shares_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "day_plan_share_grants" (
    "id" TEXT NOT NULL,
    "share_id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "access" "DayPlanShareAccess" NOT NULL DEFAULT 'VIEW',
    "user_id" TEXT,
    "invite_token" TEXT NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "day_plan_share_grants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wedding_websites" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "template_id" TEXT NOT NULL DEFAULT 'classic',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMP(3),
    "admin_hidden" BOOLEAN NOT NULL DEFAULT false,
    "content" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wedding_websites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wedding_invitations" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "template_id" TEXT NOT NULL DEFAULT 'sage-linen',
    "content" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wedding_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wedding_members" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role" "WeddingMemberRole" NOT NULL DEFAULT 'PARTNER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wedding_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wedding_invites" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "accepted_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wedding_invites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category_slug" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "due_date" TIMESTAMP(3),
    "due_reminded_at" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_custom" BOOLEAN NOT NULL DEFAULT false,
    "assignee" TEXT,
    "template_id" TEXT,
    "source" TEXT,
    "is_urgent" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guests" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "side" "GuestSide",
    "rsvp_status" "RsvpStatus" NOT NULL DEFAULT 'PENDING',
    "plus_one" BOOLEAN NOT NULL DEFAULT false,
    "plus_one_name" TEXT,
    "plus_one_attending" BOOLEAN,
    "allergies" TEXT,
    "table_label" TEXT,
    "notes" TEXT,
    "invite_token" TEXT NOT NULL,
    "responded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_items" (
    "id" TEXT NOT NULL,
    "wedding_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "estimated" INTEGER NOT NULL DEFAULT 0,
    "actual" INTEGER NOT NULL DEFAULT 0,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "external_vendor_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "budget_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_topics" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "icon" TEXT NOT NULL DEFAULT 'spark',
    "cover_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "content_topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_posts" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL DEFAULT '',
    "cover_url" TEXT,
    "kind" "ContentKind" NOT NULL DEFAULT 'ARTICLE',
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "body" JSONB NOT NULL DEFAULT '{}',
    "seo_title" TEXT NOT NULL DEFAULT '',
    "seo_description" TEXT NOT NULL DEFAULT '',
    "og_image_url" TEXT,
    "city" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "topic_id" TEXT NOT NULL,
    "author_id" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_messages" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read_at" TIMESTAMP(3),
    "status" "ContactStatus" NOT NULL DEFAULT 'NEW',
    "reply_body" TEXT,
    "replied_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "user_activity_days_day_idx" ON "user_activity_days"("day");

-- CreateIndex
CREATE INDEX "admin_user_notes_user_id_idx" ON "admin_user_notes"("user_id");

-- CreateIndex
CREATE INDEX "notifications_recipient_id_updated_at_idx" ON "notifications"("recipient_id", "updated_at");

-- CreateIndex
CREATE INDEX "notifications_recipient_id_dedup_key_idx" ON "notifications"("recipient_id", "dedup_key");

-- CreateIndex
CREATE INDEX "notifications_wedding_id_type_idx" ON "notifications"("wedding_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "push_devices_token_key" ON "push_devices"("token");

-- CreateIndex
CREATE INDEX "push_devices_user_id_idx" ON "push_devices"("user_id");

-- CreateIndex
CREATE INDEX "external_vendors_user_id_stage_idx" ON "external_vendors"("user_id", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "weddings_user_id_key" ON "weddings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "day_plan_shares_wedding_id_key" ON "day_plan_shares"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "day_plan_shares_token_key" ON "day_plan_shares"("token");

-- CreateIndex
CREATE UNIQUE INDEX "day_plan_share_grants_invite_token_key" ON "day_plan_share_grants"("invite_token");

-- CreateIndex
CREATE INDEX "day_plan_share_grants_user_id_idx" ON "day_plan_share_grants"("user_id");

-- CreateIndex
CREATE INDEX "day_plan_share_grants_share_id_idx" ON "day_plan_share_grants"("share_id");

-- CreateIndex
CREATE UNIQUE INDEX "day_plan_share_grants_share_id_email_key" ON "day_plan_share_grants"("share_id", "email");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_websites_wedding_id_key" ON "wedding_websites"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_websites_slug_key" ON "wedding_websites"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_invitations_wedding_id_key" ON "wedding_invitations"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_members_user_id_key" ON "wedding_members"("user_id");

-- CreateIndex
CREATE INDEX "wedding_members_wedding_id_idx" ON "wedding_members"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "wedding_invites_token_key" ON "wedding_invites"("token");

-- CreateIndex
CREATE INDEX "wedding_invites_wedding_id_idx" ON "wedding_invites"("wedding_id");

-- CreateIndex
CREATE INDEX "tasks_wedding_id_sort_order_idx" ON "tasks"("wedding_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "guests_invite_token_key" ON "guests"("invite_token");

-- CreateIndex
CREATE INDEX "guests_wedding_id_idx" ON "guests"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "budget_items_external_vendor_id_key" ON "budget_items"("external_vendor_id");

-- CreateIndex
CREATE INDEX "budget_items_wedding_id_idx" ON "budget_items"("wedding_id");

-- CreateIndex
CREATE UNIQUE INDEX "content_topics_slug_key" ON "content_topics"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "content_posts_slug_key" ON "content_posts"("slug");

-- CreateIndex
CREATE INDEX "content_posts_status_published_at_idx" ON "content_posts"("status", "published_at");

-- CreateIndex
CREATE INDEX "content_posts_topic_id_status_idx" ON "content_posts"("topic_id", "status");

-- CreateIndex
CREATE INDEX "contact_messages_created_at_idx" ON "contact_messages"("created_at");

-- AddForeignKey
ALTER TABLE "user_activity_days" ADD CONSTRAINT "user_activity_days_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_user_notes" ADD CONSTRAINT "admin_user_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "external_vendors" ADD CONSTRAINT "external_vendors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weddings" ADD CONSTRAINT "weddings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_plan_shares" ADD CONSTRAINT "day_plan_shares_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_plan_share_grants" ADD CONSTRAINT "day_plan_share_grants_share_id_fkey" FOREIGN KEY ("share_id") REFERENCES "day_plan_shares"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "day_plan_share_grants" ADD CONSTRAINT "day_plan_share_grants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_websites" ADD CONSTRAINT "wedding_websites_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_invitations" ADD CONSTRAINT "wedding_invitations_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_members" ADD CONSTRAINT "wedding_members_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_members" ADD CONSTRAINT "wedding_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wedding_invites" ADD CONSTRAINT "wedding_invites_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guests" ADD CONSTRAINT "guests_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_wedding_id_fkey" FOREIGN KEY ("wedding_id") REFERENCES "weddings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_items" ADD CONSTRAINT "budget_items_external_vendor_id_fkey" FOREIGN KEY ("external_vendor_id") REFERENCES "external_vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_posts" ADD CONSTRAINT "content_posts_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "content_topics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_posts" ADD CONSTRAINT "content_posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

