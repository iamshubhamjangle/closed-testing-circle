import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const APP_STATUSES = [
  "draft", // missing required info; cannot enter matchmaking
  "ready", // all required info present
  "queued", // waiting behind the owner's other app that is matching or testing
  "in_matchmaking",
  "testing",
  "completed",
  "dropped", // the owner left their cohort mid-cycle; the app was pulled from testing
] as const;
export const appStatus = pgEnum("app_status", APP_STATUSES);

export const app = pgTable(
  "app",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull(),
    // One Play Store package = one listing on the platform.
    packageName: text("package_name").notNull().unique(),
    optInUrl: text("opt_in_url").notNull(),
    installUrl: text("install_url"),
    googleGroupUrl: text("google_group_url"),
    testingInstructions: text("testing_instructions").notNull(),
    minAndroidVersion: integer("min_android_version").notNull(),
    status: appStatus("status").notNull().default("draft"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("app_owner_idx").on(t.ownerId)],
).enableRLS();

export type App = typeof app.$inferSelect;
