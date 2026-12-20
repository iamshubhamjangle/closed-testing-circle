// Dummy data for testing matchmaking and cohorts. Every dummy user has an email on the
// reserved @example.test domain, so cleanup deletes only these rows
// (apps are removed by the FK cascade).
//   npm run db:seed                      add 15 dummy users + apps (safe to re-run). With your own
//                                        app in matchmaking that makes 16 owners, so a cohort forms.
//   npm run db:seed -- --cohort=prep     also put the dummies' cohort in prep (formed 2h ago)
//   npm run db:seed -- --cohort=day5     ...or mid-testing on Day 5 (1..15), with dummy installs,
//                                        check-ins (two dummies skip days) and threads
//   npm run db:seed -- --open-spots=2    a separate dummies-only cohort on Day 3 (--open-day=N) where
//                                        2 testers left, so it lists open spots on Replacements and Home
//                                        (your own apps are not touched; re-running rebuilds it)
//   npm run db:seed:clean                remove dummies and any cohort they were in; your own app
//                                        in such a cohort goes back to matchmaking
// SEED_COUNT=n changes the number of dummies (max 18).
import { config } from "dotenv";
import { and, eq, inArray, isNull, like, notLike } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { formCohorts, serverNow, syncFeedbackThreads } from "../src/lib/cohort-core";
import { COHORT_SIZE, DAY_MS, HOUR_MS, PREP_MS, REPLACEMENT_THRESHOLD, TEST_DAYS } from "../src/lib/cohort-phase";

const { app, checkIn, cohort, cohortInstall, cohortMember, threadPost, user } = schema;

config({ path: ".env.local" });

const DOMAIN = "@example.test";
const COUNT = Math.min(18, Number(process.env.SEED_COUNT ?? 15));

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
const FEEDBACK = [
  "Onboarding was clear. The back button on the settings screen closes the app instead of going back.",
  "Smooth on my Pixel 6. Dark mode text on the empty state is a little low contrast.",
  "Crashed once after rotating during the first sync, could not reproduce after that.",
  "Works well. Would love a widget for the main action.",
];
const THREADS = [
  ["Is the Google Group required, or is the opt-in link enough?", "The opt-in link is enough, the group is optional. Thanks for checking!"],
  ["Notifications didn't arrive on Android 13 until I enabled them manually.", "Good catch, the permission prompt is coming in the next build."],
  ["Which flow would you like us to focus on this week?", "The sign-up and the first entry, please."],
];

const pool = new Pool({
  connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
  ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false },
});
const db = drizzle(pool, { schema });

const isDummy = (id: string) => id.startsWith("seed-user-");

async function seedDummy(i: number) {
  const n = String(i + 1).padStart(2, "0");
  const pkgId = APPS[i][0].toLowerCase().replace(/[^a-z]/g, "");
  const pkg = `com.dummy.${pkgId}`;
  const id = `seed-user-${n}`;
  await db.insert(user).values({ id, name: NAMES[i], email: `dummy${n}${DOMAIN}`, emailVerified: true }).onConflictDoNothing();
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

/** Cohorts (any state) that have at least one dummy member. */
async function dummyCohortIds() {
  const rows = await db
    .selectDistinct({ id: cohortMember.cohortId })
    .from(cohortMember)
    .innerJoin(user, eq(user.id, cohortMember.userId))
    .where(like(user.email, `%${DOMAIN}`));
  return rows.map((r) => r.id);
}

const OPEN_PREFIX = "seed-user-open-";

/** Cohorts of the regular dummies (not the --open-spots cohort). */
async function regularDummyCohortIds() {
  const rows = await db
    .selectDistinct({ id: cohortMember.cohortId })
    .from(cohortMember)
    .where(and(like(cohortMember.userId, "seed-user-%"), notLike(cohortMember.userId, `${OPEN_PREFIX}%`)));
  return rows.map((r) => r.id);
}

/**
 * A dummies-only cohort on Day `day` where `spots` testers left (marked dropped; their apps are dropped too),
 * so it shows open spots for the replacement flow. Rebuilt from scratch on every run.
 */
async function seedOpenCohort(spots: number, day: number) {
  if (!Number.isInteger(spots) || spots < 1 || spots > 8) throw new Error("--open-spots must be 1..8");
  if (!Number.isInteger(day) || day < 0 || day >= TEST_DAYS) throw new Error(`--open-day must be 0..${TEST_DAYS - 1}`);

  // Drop the previous open cohort and its dummies (apps cascade).
  const old = await db.selectDistinct({ id: cohortMember.cohortId }).from(cohortMember).where(like(cohortMember.userId, `${OPEN_PREFIX}%`));
  if (old.length) await db.delete(cohort).where(inArray(cohort.id, old.map((r) => r.id)));
  await db.delete(user).where(like(user.id, `${OPEN_PREFIX}%`));

  const now = serverNow();
  const formedAt = new Date(now - (day === 0 ? 2 * HOUR_MS : PREP_MS + (day - 1) * DAY_MS + 2 * HOUR_MS));
  const members: { userId: string; appId: string }[] = [];
  for (let i = 0; i < COHORT_SIZE; i++) {
    const n = String(i + 1).padStart(2, "0");
    const id = `${OPEN_PREFIX}${n}`;
    const [name, desc] = APPS[i % APPS.length];
    const pkg = `com.dummy.open.${name.toLowerCase().replace(/[^a-z]/g, "")}${n}`;
    await db.insert(user).values({ id, name: NAMES[(i + 5) % NAMES.length], email: `open${n}${DOMAIN}`, emailVerified: true });
    const [a] = await db
      .insert(app)
      .values({
        ownerId: id,
        name: `${name} ${n}`,
        description: desc + " (Dummy app for testing.)",
        packageName: pkg,
        optInUrl: `https://play.google.com/apps/testing/${pkg}`,
        installUrl: `https://play.google.com/store/apps/details?id=${pkg}`,
        testingInstructions: "Dummy testing instructions: try the main flow and report anything confusing.",
        minAndroidVersion: [8, 9, 10, 11, 12][i % 5],
        status: "testing",
        createdAt: formedAt,
      })
      .returning({ id: app.id });
    members.push({ userId: id, appId: a.id });
  }

  const active = COHORT_SIZE - spots;
  const [c] = await db
    .insert(cohort)
    .values({ formedAt, replacementSearchAt: active <= REPLACEMENT_THRESHOLD ? new Date(now) : null })
    .returning({ id: cohort.id });
  await db.insert(cohortMember).values(
    members.map((m, i) => ({
      cohortId: c.id,
      userId: m.userId,
      appId: m.appId,
      joinedAt: formedAt,
      prepDoneAt: formedAt,
      status: i >= active ? ("dropped" as const) : ("active" as const),
    })),
  );
  // Leavers' apps are pulled from testing, like the real "Leave cohort" action.
  const leftApps = members.slice(active).map((m) => m.appId);
  if (leftApps.length) await db.update(app).set({ status: "dropped" }).where(inArray(app.id, leftApps));
  await db.insert(cohortInstall).values(
    members.flatMap((m) => members.filter((o) => o.appId !== m.appId).map((o) => ({ cohortId: c.id, testerId: m.userId, appId: o.appId }))),
  );
  // Active testers checked in every elapsed day; the ones who left stopped after Day 1.
  const rows: (typeof checkIn.$inferInsert)[] = [];
  members.forEach((m, i) => {
    for (let d = 1; d < day; d++) {
      if (i >= active && d > 1) continue;
      members.forEach((o, k) => {
        if (o.appId === m.appId) return;
        rows.push({ cohortId: c.id, testerId: m.userId, appId: o.appId, day: d, feedback: (k + i + d) % 7 === 0 ? FEEDBACK[(k + d) % FEEDBACK.length] : null });
      });
    }
  });
  for (let i = 0; i < rows.length; i += 500) await db.insert(checkIn).values(rows.slice(i, i + 500));
  await syncFeedbackThreads(db, { cohortId: c.id });
  console.log(`Open-spots cohort ${c.id} at ${day === 0 ? "prep" : `Day ${day}`}: ${active} active, ${spots} open spot(s).`);
}

async function clean() {
  const ids = await dummyCohortIds();
  if (ids.length) {
    // Real members' apps in these cohorts go back to matchmaking.
    const real = await db
      .select({ appId: cohortMember.appId, userId: cohortMember.userId })
      .from(cohortMember)
      .where(inArray(cohortMember.cohortId, ids));
    const realApps = real.flatMap((m) => (m.appId && !isDummy(m.userId) ? [m.appId] : []));
    if (realApps.length) {
      await db.update(app).set({ status: "in_matchmaking" }).where(and(inArray(app.id, realApps), eq(app.status, "testing")));
    }
    await db.delete(cohort).where(inArray(cohort.id, ids));
  }
  const removed = await db.delete(user).where(like(user.email, `%${DOMAIN}`)).returning({ id: user.id });
  console.log(`Removed ${removed.length} dummy users (and their apps) and ${ids.length} cohort(s).`);
}

/** Retime the dummies' running cohort to prep or Day N, and fill in dummy activity. */
async function stageCohort(target: string) {
  const day = target === "prep" ? 0 : Number(target.replace(/^day/, ""));
  if (!Number.isInteger(day) || day < 0 || day > TEST_DAYS) {
    throw new Error(`--cohort must be "prep" or day1..day${TEST_DAYS}`);
  }

  const ids = await regularDummyCohortIds();
  let [c] = ids.length
    ? await db.select().from(cohort).where(and(inArray(cohort.id, ids), isNull(cohort.completedAt))).limit(1)
    : [];
  // Not enough owners yet (no real app in matchmaking): add dummies until a cohort forms.
  for (let i = COUNT; !c && i < NAMES.length; i++) {
    await seedDummy(i);
    const [formed] = await formCohorts(db);
    if (formed) [c] = await db.select().from(cohort).where(eq(cohort.id, formed));
  }
  if (!c) throw new Error("Could not form a cohort with the dummies");

  const now = serverNow();
  const formedAt = new Date(now - (day === 0 ? 2 * HOUR_MS : PREP_MS + (day - 1) * DAY_MS + 2 * HOUR_MS));
  await db.update(cohort).set({ formedAt }).where(eq(cohort.id, c.id));
  await db.update(cohortMember).set({ joinedAt: formedAt }).where(eq(cohortMember.cohortId, c.id));

  const members = await db.select().from(cohortMember).where(eq(cohortMember.cohortId, c.id));
  // Real members join the staged clock now (like a replacement), so the days that were skipped
  // over don't count as missed for them.
  const realIds = members.filter((m) => !isDummy(m.userId)).map((m) => m.userId);
  if (realIds.length && day > 0) {
    await db
      .update(cohortMember)
      .set({ joinedAt: new Date(now) })
      .where(and(eq(cohortMember.cohortId, c.id), inArray(cohortMember.userId, realIds)));
  }
  const dummies = members.filter((m) => isDummy(m.userId));
  const appIds = members.flatMap((m) => (m.appId ? [m.appId] : []));
  const dummyIds = dummies.map((m) => m.userId);
  await db.delete(cohortInstall).where(and(eq(cohortInstall.cohortId, c.id), inArray(cohortInstall.testerId, dummyIds)));
  await db.delete(checkIn).where(and(eq(checkIn.cohortId, c.id), inArray(checkIn.testerId, dummyIds)));
  await db.delete(threadPost).where(and(eq(threadPost.cohortId, c.id), inArray(threadPost.authorId, dummyIds)));

  // Every dummy installed everything and confirmed.
  await db.insert(cohortInstall).values(
    dummies.flatMap((m) => appIds.filter((a) => a !== m.appId).map((a) => ({ cohortId: c.id, testerId: m.userId, appId: a }))),
  );
  await db
    .update(cohortMember)
    .set({ prepDoneAt: formedAt })
    .where(and(eq(cohortMember.cohortId, c.id), inArray(cohortMember.userId, dummyIds)));

  // Check-ins for Day 1..day. The last two dummies skip some days (one goes inactive on Day 4+).
  const rows: (typeof checkIn.$inferInsert)[] = [];
  dummies.forEach((m, i) => {
    for (let d = 1; d <= day; d++) {
      if (i === dummies.length - 1 && d >= 2) continue; // stops after Day 1
      if (i === dummies.length - 2 && d === 2) continue; // misses one day
      if (d === day && i % 3 === 0) continue; // some haven't checked in today yet
      appIds.forEach((a, k) => {
        if (a === m.appId) return;
        rows.push({
          cohortId: c.id,
          testerId: m.userId,
          appId: a,
          day: d,
          feedback: (k + i + d) % 5 === 0 || d === TEST_DAYS ? FEEDBACK[(k + d) % FEEDBACK.length] : null,
        });
      });
    }
  });
  for (let i = 0; i < rows.length; i += 500) await db.insert(checkIn).values(rows.slice(i, i + 500));
  await syncFeedbackThreads(db, { cohortId: c.id });

  // A few threads on every app; the owner answers when they're a dummy.
  for (const m of members) {
    if (!m.appId) continue;
    const askers = dummies.filter((d) => d.userId !== m.userId);
    for (let t = 0; t < 2; t++) {
      const [q, a] = THREADS[(appIds.indexOf(m.appId) + t) % THREADS.length];
      const asker = askers[(appIds.indexOf(m.appId) + t * 5) % askers.length];
      const [post] = await db
        .insert(threadPost)
        .values({ cohortId: c.id, appId: m.appId, authorId: asker.userId, body: q })
        .returning({ id: threadPost.id });
      if (isDummy(m.userId)) {
        await db.insert(threadPost).values({ cohortId: c.id, appId: m.appId, authorId: m.userId, parentId: post.id, body: a });
      }
    }
  }

  // Reset statuses last: a running dev server may have synced them while activity was being written.
  // The next page load re-derives inactive members from the check-ins above.
  await db.update(cohortMember).set({ status: "active" }).where(eq(cohortMember.cohortId, c.id));
  await db.update(cohort).set({ replacementSearchAt: null }).where(eq(cohort.id, c.id));

  const real = members.filter((m) => !isDummy(m.userId)).length;
  console.log(
    `Cohort ${c.id} staged at ${day === 0 ? "prep" : `Day ${day}`} (${members.length} members, ${real} real).`,
  );
}

async function main() {
  if (process.argv.includes("--clean")) return clean();

  // --open-spots alone only builds the open-spots cohort, so no real app gets pulled into a cohort.
  const open = process.argv.find((a) => a.startsWith("--open-spots"));
  const stage = process.argv.find((a) => a.startsWith("--cohort="))?.split("=")[1];
  if (open) {
    const day = process.argv.find((a) => a.startsWith("--open-day="))?.split("=")[1];
    await seedOpenCohort(Number(open.split("=")[1] ?? 2), Number(day ?? 3));
    if (!stage) return;
  }

  for (let i = 0; i < COUNT; i++) await seedDummy(i);
  const formed = await formCohorts(db);
  console.log(
    `Seeded ${COUNT} dummy users, each with one app in matchmaking.` +
      (formed.length ? ` Formed ${formed.length} cohort(s).` : " No cohort formed yet (needs 16 owners).") +
      " Remove with: npm run db:seed:clean",
  );

  if (stage) await stageCohort(stage);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
