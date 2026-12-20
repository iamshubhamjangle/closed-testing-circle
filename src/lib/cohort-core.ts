// Cohort formation and completion. No "server-only" import and relative paths only,
// so scripts/seed.ts (run with tsx) can use it too.
import { and, asc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "../db/schema";
import { COHORT_SIZE, DAY_MS, PREP_MS, TEST_DAYS } from "./cohort-phase";

const { app, cohort, cohortMember, checkIn, threadPost } = schema;

export type Database = NodePgDatabase<typeof schema>;
export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Serialises cohort formation/completion across requests and server instances. */
const COHORT_LOCK = 72_160_015;

/**
 * The cohort clock. In development, DEV_CLOCK_OFFSET_HOURS (in .env.local) moves it forward
 * so prep and the 15 days can be checked without waiting. Ignored in production.
 */
export function serverNow() {
  const hours = process.env.NODE_ENV === "production" ? 0 : Number(process.env.DEV_CLOCK_OFFSET_HOURS ?? 0);
  return Date.now() + (Number.isFinite(hours) ? hours * 60 * 60 * 1000 : 0);
}

/**
 * Check-in feedback lives in the app's threads, marked as feedback. Creates, updates or removes
 * the feedback thread for check-ins (one check-in, or every check-in of a cohort).
 */
export async function syncFeedbackThreads(db: Database | Tx, where: { checkInId: string } | { cohortId: string }) {
  const filter = "checkInId" in where ? sql`c.id = ${where.checkInId}` : sql`c.cohort_id = ${where.cohortId}`;
  await db.execute(sql`
    insert into ${threadPost} (cohort_id, app_id, author_id, check_in_id, feedback_day, body, created_at)
    select c.cohort_id, c.app_id, c.tester_id, c.id, c.day, c.feedback, c.created_at
    from ${checkIn} c
    where ${filter} and coalesce(btrim(c.feedback), '') <> ''
    on conflict (check_in_id) do update set body = excluded.body`);
  await db.execute(sql`
    delete from ${threadPost} t using ${checkIn} c
    where t.check_in_id = c.id and ${filter} and coalesce(btrim(c.feedback), '') = ''`);
}

/** Transaction-scoped advisory lock shared by cohort formation, completion and replacement joins. */
export async function lock(tx: Tx) {
  await tx.execute(sql`select pg_advisory_xact_lock(${COHORT_LOCK})`);
}

/** Inside the lock: group waiting apps (oldest first, one per owner) into cohorts of 16. */
async function formInTx(tx: Tx, now: number) {
  const waiting = await tx
    .select({ id: app.id, ownerId: app.ownerId })
    .from(app)
    .where(eq(app.status, "in_matchmaking"))
    .orderBy(asc(app.createdAt), asc(app.id));

  const owners = new Set<string>();
  const picks: typeof waiting = [];
  for (const a of waiting) {
    if (owners.has(a.ownerId)) continue;
    owners.add(a.ownerId);
    picks.push(a);
  }

  const formed: string[] = [];
  while (picks.length >= COHORT_SIZE) {
    const group = picks.splice(0, COHORT_SIZE);
    const at = new Date(now);
    const [c] = await tx.insert(cohort).values({ formedAt: at }).returning({ id: cohort.id });
    await tx
      .insert(cohortMember)
      .values(group.map((a) => ({ cohortId: c.id, userId: a.ownerId, appId: a.id, joinedAt: at })));
    await tx
      .update(app)
      .set({ status: "testing", updatedAt: at })
      .where(inArray(
        app.id,
        group.map((a) => a.id),
      ));
    formed.push(c.id);
  }
  return formed;
}

/**
 * Form every cohort that can be formed. Idempotent and race-safe: runs under a
 * transaction-scoped advisory lock, and apps leave `in_matchmaking` in the same transaction.
 */
export async function formCohorts(db: Database, now = serverNow()) {
  return db.transaction(async (tx) => {
    await lock(tx);
    return formInTx(tx, now);
  });
}

/**
 * Close cohorts whose 15 days are over: member apps become `completed`, each member's
 * oldest queued app enters matchmaking, and any cohort that can now form is formed.
 */
export async function finalizeCohorts(db: Database, now = serverNow()) {
  const cutoff = new Date(now - PREP_MS - TEST_DAYS * DAY_MS);
  return db.transaction(async (tx) => {
    await lock(tx);
    const due = await tx
      .select({ id: cohort.id })
      .from(cohort)
      .where(and(isNull(cohort.completedAt), lte(cohort.formedAt, cutoff)));
    if (due.length === 0) return { completed: 0, formed: [] as string[] };

    const at = new Date(now);
    const members = await tx
      .select({ userId: cohortMember.userId, appId: cohortMember.appId })
      .from(cohortMember)
      .where(inArray(
        cohortMember.cohortId,
        due.map((c) => c.id),
      ));
    const appIds = members.flatMap((m) => (m.appId ? [m.appId] : []));
    if (appIds.length) {
      await tx
        .update(app)
        .set({ status: "completed", updatedAt: at })
        .where(and(inArray(app.id, appIds), ne(app.status, "dropped")));
    }
    await tx.update(cohort).set({ completedAt: at }).where(inArray(
      cohort.id,
      due.map((c) => c.id),
    ));

    // Keep queue semantics: one active app per user. Promote the oldest queued app
    // only for members who no longer have one matching or testing.
    const userIds = [...new Set(members.map((m) => m.userId))];
    if (userIds.length) {
      const rows = await tx
        .select({ id: app.id, ownerId: app.ownerId, status: app.status })
        .from(app)
        .where(and(inArray(app.ownerId, userIds), inArray(app.status, ["queued", "in_matchmaking", "testing"])))
        .orderBy(asc(app.createdAt), asc(app.id));
      const busy = new Set(rows.filter((r) => r.status !== "queued").map((r) => r.ownerId));
      const promote: string[] = [];
      for (const r of rows) {
        if (r.status !== "queued" || busy.has(r.ownerId)) continue;
        busy.add(r.ownerId);
        promote.push(r.id);
      }
      if (promote.length) {
        await tx.update(app).set({ status: "in_matchmaking", updatedAt: at }).where(inArray(app.id, promote));
      }
    }

    return { completed: due.length, formed: await formInTx(tx, now) };
  });
}
