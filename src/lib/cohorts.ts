import "server-only";
import { and, asc, count, countDistinct, desc, eq, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  app,
  checkIn,
  cohort,
  cohortInstall,
  cohortMember,
  threadPost,
  threadRead,
  user,
  type Cohort,
  type CohortMember,
} from "@/db/schema";
import { finalizeCohorts, formCohorts, serverNow } from "./cohort-core";
import {
  COHORT_SIZE,
  DAY_MS,
  MISSED_DAYS_LIMIT,
  PREP_MS,
  REPLACEMENT_THRESHOLD,
  TEST_DAYS,
  cohortPhase,
  firstAccountableDay,
  type CohortPhase,
} from "./cohort-phase";

export { serverNow };

const parentPost = alias(threadPost, "parent_post");

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "Member";

/**
 * Lazy maintenance on read: close finished cohorts and form any cohort that can form.
 * Both checks are cheap; the advisory-locked work only runs when something is due.
 */
export async function ensureCohortsUpToDate(now = serverNow()) {
  const cutoff = new Date(now - PREP_MS - TEST_DAYS * DAY_MS);
  const [[due], [waiting]] = await Promise.all([
    db
      .select({ id: cohort.id })
      .from(cohort)
      .where(and(isNull(cohort.completedAt), lte(cohort.formedAt, cutoff)))
      .limit(1),
    db.select({ n: countDistinct(app.ownerId) }).from(app).where(eq(app.status, "in_matchmaking")),
  ]);
  if (due) await finalizeCohorts(db, now);
  else if (waiting.n >= COHORT_SIZE) await formCohorts(db, now);
}

/**
 * The user's running cohort membership (cohort not completed yet), if any. A completed cohort is
 * history: it shows up in testing reports, not on the Testing page.
 */
export async function getMembership(userId: string) {
  const [row] = await db
    .select({ member: cohortMember, cohort })
    .from(cohortMember)
    .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
    .where(
      and(
        eq(cohortMember.userId, userId),
        isNull(cohort.completedAt),
        // Leaving frees the user: a leaver's app is pulled from testing too.
        ne(cohortMember.status, "dropped"),
      ),
    )
    .orderBy(desc(cohort.formedAt))
    .limit(1);
  return row ?? null;
}

/** The cohort that holds an app, plus the caller's membership in it (null if not a member). */
export async function getAppCohortAccess(userId: string, appId: string) {
  const [holder] = await db
    .select({ cohortId: cohortMember.cohortId, ownerId: cohortMember.userId, appStatus: app.status })
    .from(cohortMember)
    .innerJoin(app, eq(app.id, cohortMember.appId))
    .where(eq(cohortMember.appId, appId))
    .limit(1);
  if (!holder) return null;
  const [row] = await db
    .select({ member: cohortMember, cohort })
    .from(cohortMember)
    .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
    .where(and(eq(cohortMember.cohortId, holder.cohortId), eq(cohortMember.userId, userId)))
    .limit(1);
  if (!row) return null;
  return { ...row, appOwnerId: holder.ownerId, appDropped: holder.appStatus === "dropped" };
}

/** Check-in days completed vs missed for a member, over the days that have fully elapsed. */
function missedDays(
  c: Pick<Cohort, "formedAt">,
  m: Pick<CohortMember, "joinedAt" | "appId" | "status">,
  elapsedDays: number,
  perDay: Map<number, number>,
  appsInCohort: number,
) {
  const required = appsInCohort - (m.appId && m.status !== "dropped" ? 1 : 0);
  let missed = 0;
  for (let d = firstAccountableDay(c.formedAt, m.joinedAt); d <= elapsedDays; d++) {
    if ((perDay.get(d) ?? 0) < required) missed++;
  }
  return missed;
}

export type CohortAppDTO = {
  id: string;
  name: string;
  description: string;
  packageName: string;
  optInUrl: string;
  installUrl: string | null;
  googleGroupUrl: string | null;
  testingInstructions: string;
  minAndroidVersion: number;
  ownerName: string;
  ownerStatus: CohortMember["status"];
  isMine: boolean;
  installed: boolean;
  checkedInToday: boolean;
  todayFeedback: string | null;
  threadCount: number;
  unreadCount: number;
  /** The owner left mid-cycle and the app was pulled from testing. */
  dropped: boolean;
};

export type CohortView = {
  serverNow: number;
  cohort: {
    id: string;
    formedAt: string;
    phase: CohortPhase;
    day: number;
    totalDays: number;
    testingStartsAt: number;
    nextAt: number | null;
    endsAt: number;
    activeMembers: number;
    memberCount: number;
    replacementSearch: boolean;
  };
  me: {
    status: CohortMember["status"];
    isReplacement: boolean;
    prepDoneAt: string | null;
    missedDays: number;
    appId: string | null;
    /** First cohort day this member is accountable for (later than 1 for replacements). */
    firstDay: number;
  };
  apps: CohortAppDTO[];
  progress: { installed: number; installTarget: number; today: number; todayTarget: number };
  /** My check-ins per cohort day, Day 1..current. */
  history: { day: number; done: number; target: number }[];
  myApp: {
    id: string;
    name: string;
    installs: number;
    testersToday: number;
    unreadCount: number;
    feedback: { id: string; day: number; tester: string; feedback: string; createdAt: string }[];
  } | null;
};

export async function getCohortView(userId: string): Promise<CohortView | null> {
  const now = serverNow();
  await ensureCohortsUpToDate(now);
  const membership = await getMembership(userId);
  if (!membership) return null;
  const { cohort: c, member: me } = membership;
  const phase = cohortPhase(c.formedAt, now);
  const elapsedDays = phase.phase === "testing" ? phase.day - 1 : phase.phase === "completed" ? TEST_DAYS : 0;

  const [members, myInstalls, myCheckIns, perTesterDay, threadStats, installsOnMine, myFeedback] = await Promise.all([
    db
      .select({ member: cohortMember, app, ownerName: user.name })
      .from(cohortMember)
      .innerJoin(user, eq(user.id, cohortMember.userId))
      .leftJoin(app, eq(app.id, cohortMember.appId))
      .where(eq(cohortMember.cohortId, c.id))
      .orderBy(asc(app.createdAt)),
    db
      .select({ appId: cohortInstall.appId })
      .from(cohortInstall)
      .where(and(eq(cohortInstall.cohortId, c.id), eq(cohortInstall.testerId, userId))),
    db
      .select({ appId: checkIn.appId, day: checkIn.day, feedback: checkIn.feedback })
      .from(checkIn)
      .where(and(eq(checkIn.cohortId, c.id), eq(checkIn.testerId, userId))),
    db
      .select({ testerId: checkIn.testerId, day: checkIn.day, n: count() })
      .from(checkIn)
      .where(eq(checkIn.cohortId, c.id))
      .groupBy(checkIn.testerId, checkIn.day),
    db
      .select({
        appId: threadPost.appId,
        threads: sql<number>`count(*) filter (where ${threadPost.parentId} is null)`.mapWith(Number),
        // "New" only counts what concerns me: replies to my own threads, and anything posted on my own app.
        unread: sql<number>`count(*) filter (where ${threadPost.authorId} <> ${userId} and ${threadPost.createdAt} > coalesce(${threadRead.lastReadAt}, '-infinity'::timestamp) and (${parentPost.authorId} = ${userId} or ${threadPost.appId} = ${me.appId ?? null}))`.mapWith(Number),
      })
      .from(threadPost)
      .leftJoin(parentPost, eq(parentPost.id, threadPost.parentId))
      .leftJoin(threadRead, and(eq(threadRead.appId, threadPost.appId), eq(threadRead.userId, userId)))
      .where(eq(threadPost.cohortId, c.id))
      .groupBy(threadPost.appId),
    me.appId
      ? db.select({ n: count() }).from(cohortInstall).where(eq(cohortInstall.appId, me.appId))
      : Promise.resolve([{ n: 0 }]),
    // Feedback on my own app. Fetched alongside the rest: my app id is already known from my membership.
    me.appId
      ? db
          .select({ id: checkIn.id, day: checkIn.day, feedback: checkIn.feedback, createdAt: checkIn.createdAt, tester: user.name })
          .from(checkIn)
          .innerJoin(user, eq(user.id, checkIn.testerId))
          .where(eq(checkIn.appId, me.appId))
          .orderBy(desc(checkIn.day), desc(checkIn.createdAt))
      : Promise.resolve([]),
  ]);

  const appsInCohort = members.filter((m) => m.app && m.app.status !== "dropped").length;

  // Keep member status in step with the rules: 2 missed days = inactive; at 14 active, look for replacements.
  const perDayByTester = new Map<string, Map<number, number>>();
  for (const r of perTesterDay) {
    const map = perDayByTester.get(r.testerId) ?? new Map<number, number>();
    map.set(r.day, r.n);
    perDayByTester.set(r.testerId, map);
  }
  let myMissed = 0;
  const toInactive: string[] = [];
  for (const { member } of members) {
    const missed = missedDays(c, member, elapsedDays, perDayByTester.get(member.userId) ?? new Map(), appsInCohort);
    if (member.userId === userId) myMissed = missed;
    if (member.status === "active" && missed >= MISSED_DAYS_LIMIT) {
      toInactive.push(member.id);
      member.status = "inactive";
    }
  }
  const activeMembers = members.filter((m) => m.member.status === "active").length;
  if (!c.completedAt && (toInactive.length || (activeMembers <= REPLACEMENT_THRESHOLD && !c.replacementSearchAt))) {
    await db.transaction(async (tx) => {
      for (const id of toInactive) {
        await tx.update(cohortMember).set({ status: "inactive" }).where(and(eq(cohortMember.id, id), eq(cohortMember.status, "active")));
      }
      if (activeMembers <= REPLACEMENT_THRESHOLD && !c.replacementSearchAt) {
        await tx.update(cohort).set({ replacementSearchAt: new Date(now) }).where(and(eq(cohort.id, c.id), isNull(cohort.replacementSearchAt)));
        c.replacementSearchAt = new Date(now);
      }
    });
  }

  const installed = new Set(myInstalls.map((r) => r.appId));
  const today = new Map(
    myCheckIns.filter((r) => phase.phase === "testing" && r.day === phase.day).map((r) => [r.appId, r.feedback]),
  );
  const threads = new Map(threadStats.map((r) => [r.appId, r]));
  const meRow = members.find((m) => m.member.userId === userId)!;

  const apps: CohortAppDTO[] = members.flatMap(({ member, app: a, ownerName }) =>
    a
      ? [
          {
            id: a.id,
            name: a.name,
            description: a.description,
            packageName: a.packageName,
            optInUrl: a.optInUrl,
            installUrl: a.installUrl,
            googleGroupUrl: a.googleGroupUrl,
            testingInstructions: a.testingInstructions,
            minAndroidVersion: a.minAndroidVersion,
            ownerName: member.userId === userId ? "You" : firstName(ownerName),
            ownerStatus: member.status,
            isMine: member.userId === userId,
            installed: installed.has(a.id),
            checkedInToday: today.has(a.id),
            todayFeedback: today.get(a.id) ?? null,
            threadCount: threads.get(a.id)?.threads ?? 0,
            unreadCount: threads.get(a.id)?.unread ?? 0,
            dropped: a.status === "dropped",
          },
        ]
      : [],
  );
  // Dropped apps are listed for the record but no longer installed or checked in.
  const others = apps.filter((a) => !a.isMine && !a.dropped);

  const history: CohortView["history"] = [];
  const lastDay = phase.phase === "testing" ? phase.day : phase.phase === "completed" ? TEST_DAYS : 0;
  const firstDay = firstAccountableDay(c.formedAt, me.joinedAt);
  // Days before a replacement joined aren't theirs, so they're left out (not shown as missed).
  const startDay = Math.min(firstDay, phase.day || firstDay, ...myCheckIns.map((r) => r.day));
  for (let d = startDay; d <= lastDay; d++) {
    history.push({ day: d, done: myCheckIns.filter((r) => r.day === d).length, target: others.length });
  }

  let myApp: CohortView["myApp"] = null;
  const mine = apps.find((a) => a.isMine);
  if (mine) {
    const feedback = myFeedback;
    myApp = {
      id: mine.id,
      name: mine.name,
      installs: installsOnMine[0].n,
      testersToday: phase.phase === "testing" ? feedback.filter((f) => f.day === phase.day).length : 0,
      unreadCount: mine.unreadCount,
      feedback: feedback.flatMap((f) =>
        f.feedback
          ? [{ id: f.id, day: f.day, tester: firstName(f.tester), feedback: f.feedback, createdAt: f.createdAt.toISOString() }]
          : [],
      ),
    };
  }

  return {
    serverNow: now,
    cohort: {
      id: c.id,
      formedAt: c.formedAt.toISOString(),
      phase: phase.phase,
      day: phase.day,
      totalDays: TEST_DAYS,
      testingStartsAt: phase.testingStartsAt,
      nextAt: phase.nextAt,
      endsAt: phase.endsAt,
      activeMembers,
      memberCount: members.length,
      replacementSearch: !!c.replacementSearchAt && !c.completedAt,
    },
    me: {
      status: meRow.member.status,
      isReplacement: meRow.member.isReplacement,
      prepDoneAt: me.prepDoneAt?.toISOString() ?? null,
      missedDays: myMissed,
      appId: me.appId,
      firstDay,
    },
    apps,
    progress: {
      installed: others.filter((a) => a.installed).length,
      installTarget: others.length,
      today: others.filter((a) => a.checkedInToday).length,
      todayTarget: others.length,
    },
    history,
    myApp,
  };
}

export type ThreadPostDTO = {
  id: string;
  body: string;
  createdAt: string;
  author: string;
  isAppOwner: boolean;
  isMe: boolean;
  /** Set when the post is a tester's check-in feedback for that cohort day. */
  feedbackDay: number | null;
};
export type ThreadDTO = ThreadPostDTO & { replies: ThreadPostDTO[] };

/** Compact overview for Dashboard and My Apps. */
export type CohortSummary = {
  serverNow: number;
  phase: CohortPhase;
  day: number;
  totalDays: number;
  nextAt: number | null;
  appId: string | null;
  appName: string | null;
  prepDone: boolean;
  installed: number;
  installTarget: number;
  checkedToday: number;
  todayTarget: number;
  testersOnMyAppToday: number;
  unreadOnMyApp: number;
  unreadTotal: number;
  missedDays: number;
};

export function toSummary(v: CohortView): CohortSummary {
  return {
    serverNow: v.serverNow,
    phase: v.cohort.phase,
    day: v.cohort.day,
    totalDays: v.cohort.totalDays,
    nextAt: v.cohort.nextAt,
    appId: v.myApp?.id ?? null,
    appName: v.myApp?.name ?? null,
    prepDone: !!v.me.prepDoneAt,
    installed: v.progress.installed,
    installTarget: v.progress.installTarget,
    checkedToday: v.progress.today,
    todayTarget: v.progress.todayTarget,
    testersOnMyAppToday: v.myApp?.testersToday ?? 0,
    unreadOnMyApp: v.myApp?.unreadCount ?? 0,
    unreadTotal: v.apps.reduce((n, a) => n + a.unreadCount, 0),
    missedDays: v.me.missedDays,
  };
}

export async function getCohortSummary(userId: string) {
  const view = await getCohortView(userId);
  return view ? toSummary(view) : null;
}

/** One of the user's apps that has (or had) a cohort, so it has a testing report. */
export type ReportAppDTO = {
  id: string;
  name: string;
  packageName: string;
  status: string;
  /** When the cohort finished; null while it's still running. */
  completedAt: string | null;
};

/** The user's apps with a testing report, newest cohort first. */
export async function listReportApps(userId: string): Promise<ReportAppDTO[]> {
  const rows = await db
    .select({ id: app.id, name: app.name, packageName: app.packageName, status: app.status, completedAt: cohort.completedAt })
    .from(cohortMember)
    .innerJoin(app, eq(app.id, cohortMember.appId))
    .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
    .where(eq(app.ownerId, userId))
    .orderBy(desc(cohort.formedAt));
  return rows.map((r) => ({ ...r, completedAt: r.completedAt?.toISOString() ?? null }));
}

/** Whether the user has an app queued or matching (their next cohort is on its way). */
export async function hasAppMatching(userId: string) {
  const [row] = await db
    .select({ id: app.id })
    .from(app)
    .where(and(eq(app.ownerId, userId), inArray(app.status, ["queued", "in_matchmaking"])))
    .limit(1);
  return !!row;
}
