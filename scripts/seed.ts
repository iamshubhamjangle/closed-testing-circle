// Dummy data for testing matchmaking. Every dummy user has an email on the
// reserved @example.test domain, so cleanup deletes only these rows
// (apps are removed by the FK cascade).
//   npm run db:seed         add dummy users + apps (safe to re-run)
//   npm run db:seed:clean   remove them
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { like } from "drizzle-orm";
import { Pool } from "pg";
import { app, user } from "../src/db/schema";

config({ path: ".env.local" });

const DOMAIN = "@example.test";
const COUNT = Number(process.env.SEED_COUNT ?? 13);

const NAMES = [
  "Aarav Mehta", "Bianca Rossi", "Chen Wei", "Dara Okafor", "Elif Demir", "Farid Haddad", "Grace Liu",
  "Hiro Tanaka", "Ines Duarte", "Jonas Berg", "Keiko Sato", "Liam Walsh", "Maya Patel", "Noor Rahman",
  "Omar Aziz", "Priya Nair", "Quinn Foster", "Rosa Alvarez",
];
const APPS = [
  ["Habit Hive", "Track daily habits with streaks and gentle reminders."],
  ["Pocket Ledger", "A simple offline-first expense tracker for everyday spending."],
  ["Trail Notes", "Record hiking routes, photos and notes without a signal."],
  ["Recipe Shelf", "Save recipes from the web and plan the week's meals."],
  ["Focus Timer", "A minimalist pomodoro timer with ambient sounds."],
  ["Plant Pal", "Reminders and care guides for houseplants."],
  ["Split Easy", "Share bills with friends and settle up quickly."],
  ["Word Orbit", "A relaxing word puzzle with a new challenge each day."],
  ["Gym Log", "Log sets and reps and watch progress over time."],
  ["Bus Buddy", "Offline timetables for local buses and trams."],
  ["Mood Pages", "A private journal with quick mood check-ins."],
  ["Unit Flip", "Fast unit and currency converter with a clean layout."],
  ["Sky Sketch", "Draw on photos of the sky and share the results."],
  ["Quiet Hours", "Schedule do-not-disturb windows around your routine."],
  ["Pet Diary", "Vet visits, meds and feeding schedules for your pets."],
  ["Tiny Budget", "Envelope budgeting that fits on one screen."],
  ["Lang Cards", "Flashcards with spaced repetition for language learners."],
  ["Beat Pad", "Tap out simple beats and loops on your phone."],
];

const pool = new Pool({
  connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
});
const db = drizzle(pool);

async function main() {
  if (process.argv.includes("--clean")) {
    const removed = await db.delete(user).where(like(user.email, `%${DOMAIN}`)).returning({ id: user.id });
    console.log(`Removed ${removed.length} dummy users (and their apps).`);
    return;
  }

  for (let i = 0; i < COUNT; i++) {
    const n = String(i + 1).padStart(2, "0");
    const pkgId = APPS[i][0].toLowerCase().replace(/[^a-z]/g, "");
    const pkg = `com.dummy.${pkgId}`;
    const id = `seed-user-${n}`;
    await db.insert(user).values({
      id,
      name: NAMES[i],
      email: `dummy${n}${DOMAIN}`,
      emailVerified: true,
    }).onConflictDoNothing();
    await db.insert(app).values({
      ownerId: id,
      name: APPS[i][0],
      description: APPS[i][1] + " (Dummy app for testing.)",
      packageName: pkg,
      optInUrl: `https://play.google.com/apps/testing/${pkg}`,
      installUrl: `https://play.google.com/store/apps/details?id=${pkg}`,
      testingInstructions: "Dummy testing instructions: try the main flow and report anything confusing.",
      minAndroidVersion: [8, 9, 10, 11, 12][i % 5],
      status: "in_matchmaking",
    }).onConflictDoNothing();
  }
  console.log(`Seeded ${COUNT} dummy users, each with one app in matchmaking. Remove with: npm run db:seed:clean`);
}

main().finally(() => pool.end());
