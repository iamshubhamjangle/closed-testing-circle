import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { app } from "./apps";
import { user } from "./auth";

// A cohort is 16 apps (one per owner) whose owners test each other's apps.
// Its phase is derived from formedAt (see lib/cohort-core.ts), so no cron is needed:
// prep for the first 24h, then Day 1..15, then completed.
export const cohort = pgTable("cohort", {
  id: uuid("id").primaryKey().defaultRandom(),
  formedAt: timestamp("formed_at").notNull().defaultNow(),
  // Set once the 15 days are over and member apps were marked completed.
  completedAt: timestamp("completed_at"),
  // Set when active members fall to 14 or fewer; the replacement flow picks it up.
  replacementSearchAt: timestamp("replacement_search_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}).enableRLS();

export const MEMBER_STATUSES = [
  "active",
  "inactive", // missed 2+ check-in days
  "dropped", // left or removed; their app stays in the cohort
] as const;
export const memberStatus = pgEnum("cohort_member_status", MEMBER_STATUSES);

export const cohortMember = pgTable(
  "cohort_member",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohort.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Null for a replacement tester who joined without an app.
    appId: uuid("app_id").references(() => app.id, { onDelete: "cascade" }),
    status: memberStatus("status").notNull().default("active"),
    // Replacements join the cohort's existing clock; their own period starts here.
    isReplacement: boolean("is_replacement").notNull().default(false),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
    // Member confirmed every other app is installed.
    prepDoneAt: timestamp("prep_done_at"),
  },
  (t) => [
    unique("cohort_member_cohort_user_uq").on(t.cohortId, t.userId),
    unique("cohort_member_app_uq").on(t.appId),
    index("cohort_member_user_idx").on(t.userId),
  ],
).enableRLS();

/** A tester ticked "Installed" for another member's app. */
export const cohortInstall = pgTable(
  "cohort_install",
  {
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohort.id, { onDelete: "cascade" }),
    testerId: text("tester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appId: uuid("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    installedAt: timestamp("installed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.testerId, t.appId] }), index("cohort_install_cohort_idx").on(t.cohortId)],
).enableRLS();

/** "Tested today" for one app on one cohort day. Its feedback is also posted to the app's threads. */
export const checkIn = pgTable(
  "check_in",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohort.id, { onDelete: "cascade" }),
    testerId: text("tester_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appId: uuid("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    feedback: text("feedback"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("check_in_tester_app_day_uq").on(t.testerId, t.appId, t.day),
    index("check_in_cohort_idx").on(t.cohortId),
  ],
).enableRLS();

/** Threads: feedback and Q&A per app, visible to the whole cohort. Replies are one level deep. */
export const threadPost = pgTable(
  "thread_post",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohort.id, { onDelete: "cascade" }),
    appId: uuid("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Null for a top-level thread; otherwise the thread it replies to (never a reply).
    parentId: uuid("parent_id").references((): AnyPgColumn => threadPost.id, { onDelete: "cascade" }),
    // Set when this thread is a tester's check-in feedback (kept in step with the check-in).
    checkInId: uuid("check_in_id")
      .unique()
      .references(() => checkIn.id, { onDelete: "cascade" }),
    feedbackDay: integer("feedback_day"),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [index("thread_post_app_idx").on(t.appId), index("thread_post_parent_idx").on(t.parentId)],
).enableRLS();

/** When a user last opened an app's threads, for unread counts. */
export const threadRead = pgTable(
  "thread_read",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    appId: uuid("app_id")
      .notNull()
      .references(() => app.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.appId] })],
).enableRLS();

export type Cohort = typeof cohort.$inferSelect;
export type CohortMember = typeof cohortMember.$inferSelect;
export type CheckIn = typeof checkIn.$inferSelect;
export type ThreadPost = typeof threadPost.$inferSelect;
