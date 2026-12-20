import "server-only";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { app, cohort, cohortMember } from "@/db/schema";
import { lock, serverNow } from "./cohort-core";
import { COHORT_SIZE, REPLACEMENT_THRESHOLD, TEST_DAYS, cohortPhase, firstAccountableDay } from "./cohort-phase";
import { ensureCohortsUpToDate, getMembership } from "./cohorts";

/** A running cohort that lost testers and can take replacements. */
export type OpenSpot = {
  cohortId: string;
  phase: "prep" | "testing";
  /** 0 during prep, otherwise the current cohort day. */
  day: number;
  totalDays: number;
  apps: number;
  activeMembers: number;
  openSpots: number;
  /** The cohort day a replacement joining now would start on. */
  startsOnDay: number;
  /** Check-in days a replacement joining now would take part in. */
  daysToHelp: number;
  endsAt: number;
};

export type ReplacementEligibility =
  | { canJoin: true; reason: null }
  | { canJoin: false; reason: string };

/**
 * Who can join as a replacement: someone who isn't in a running cohort and has no app queued,
 * matching or testing. A matching app would pull them into a second cohort mid-replacement.
 */
export async function getReplacementEligibility(userId: string): Promise<ReplacementEligibility> {
  const membership = await getMembership(userId);
  if (membership) {
    return { canJoin: false, reason: "You're already in a running cohort. Replacements are for members who aren't in one." };
  }
  const [busy] = await db
    .select({ name: app.name, status: app.status })
    .from(app)
    .where(and(eq(app.ownerId, userId), inArray(app.status, ["queued", "in_matchmaking", "testing"])))
    .limit(1);
  if (busy) {
    return {
      canJoin: false,
      reason: `${busy.name} is ${busy.status === "queued" ? "queued" : "in matchmaking"}, so you'll join a cohort with it. Replacements are for members who aren't matching.`,
    };
  }
  return { canJoin: true, reason: null };
}

/** Running cohorts with fewer than 16 active members, most at-risk first. */
export async function listOpenSpots(now = serverNow()): Promise<OpenSpot[]> {
  const rows = await db
    .select({
      id: cohort.id,
      formedAt: cohort.formedAt,
      active: sql<number>`count(*) filter (where ${cohortMember.status} = 'active')`.mapWith(Number),
      apps: sql<number>`count(${cohortMember.appId}) filter (where ${cohortMember.status} <> 'dropped')`.mapWith(Number),
    })
    .from(cohort)
    .innerJoin(cohortMember, eq(cohortMember.cohortId, cohort.id))
    .where(isNull(cohort.completedAt))
    .groupBy(cohort.id, cohort.formedAt)
    .orderBy(asc(cohort.formedAt));

  const spots: OpenSpot[] = [];
  for (const r of rows) {
    const p = cohortPhase(r.formedAt, now);
    if (p.phase === "completed" || r.active >= COHORT_SIZE) continue;
    const startsOnDay = firstAccountableDay(r.formedAt, now);
    if (startsOnDay > TEST_DAYS) continue; // nothing left to help with
    spots.push({
      cohortId: r.id,
      phase: p.phase,
      day: p.day,
      totalDays: TEST_DAYS,
      apps: r.apps,
      activeMembers: r.active,
      openSpots: COHORT_SIZE - r.active,
      startsOnDay,
      daysToHelp: TEST_DAYS - startsOnDay + 1,
      endsAt: p.endsAt,
    });
  }
  // Cohorts closest to falling short come first.
  return spots.sort((a, b) => a.activeMembers - b.activeMembers || b.daysToHelp - a.daysToHelp);
}

export async function getReplacements(userId: string) {
  const now = serverNow();
  await ensureCohortsUpToDate(now);
  const [spots, eligibility] = await Promise.all([listOpenSpots(now), getReplacementEligibility(userId)]);
  return { spots, eligibility };
}

export type JoinResult = { ok: true } | { ok: false; status: 404 | 409; error: string };

/**
 * Join a running cohort as a replacement tester (no app). Race-safe: runs under the cohort
 * advisory lock, re-checks eligibility and caps the cohort at 16 active members.
 */
export async function joinAsReplacement(userId: string, cohortId: string): Promise<JoinResult> {
  const now = serverNow();
  await ensureCohortsUpToDate(now);
  return db.transaction(async (tx) => {
    await lock(tx);

    const [c] = await tx.select().from(cohort).where(eq(cohort.id, cohortId)).limit(1);
    if (!c) return { ok: false, status: 404, error: "Cohort not found" };
    const p = cohortPhase(c.formedAt, now);
    if (c.completedAt || p.phase === "completed" || firstAccountableDay(c.formedAt, now) > TEST_DAYS) {
      return { ok: false, status: 409, error: "This cohort has finished" };
    }

    const [running] = await tx
      .select({ id: cohortMember.id })
      .from(cohortMember)
      .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
      .where(and(eq(cohortMember.userId, userId), isNull(cohort.completedAt)))
      .limit(1);
    if (running) return { ok: false, status: 409, error: "You're already in a running cohort" };
    const [busy] = await tx
      .select({ id: app.id })
      .from(app)
      .where(and(eq(app.ownerId, userId), inArray(app.status, ["queued", "in_matchmaking", "testing"])))
      .limit(1);
    if (busy) return { ok: false, status: 409, error: "You have an app matching or queued, so you can't join as a replacement" };

    const [{ active }] = await tx
      .select({ active: sql<number>`count(*) filter (where ${cohortMember.status} = 'active')`.mapWith(Number) })
      .from(cohortMember)
      .where(eq(cohortMember.cohortId, cohortId));
    if (active >= COHORT_SIZE) return { ok: false, status: 409, error: "This cohort's open spots were just filled" };

    const at = new Date(now);
    await tx.insert(cohortMember).values({ cohortId, userId, appId: null, isReplacement: true, joinedAt: at });
    // Back above the threshold: stop flagging the cohort as looking for replacements.
    if (active + 1 > REPLACEMENT_THRESHOLD && c.replacementSearchAt) {
      await tx.update(cohort).set({ replacementSearchAt: null }).where(eq(cohort.id, cohortId));
    }
    return { ok: true };
  });
}
