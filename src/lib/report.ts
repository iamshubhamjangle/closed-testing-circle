import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { app, checkIn, cohort, cohortInstall, cohortMember, threadPost, user, type CohortMember } from "@/db/schema";
import { serverNow } from "./cohort-core";
import { TEST_DAYS, cohortPhase, firstAccountableDay, type CohortPhase } from "./cohort-phase";

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "Member";

export type ReportCell = "done" | "missed" | "today" | "upcoming" | "not-joined";

export type ReportTester = {
  label: string;
  name: string;
  isReplacement: boolean;
  status: CohortMember["status"];
  joinedAt: Date;
  /** First cohort day this tester was accountable for. */
  firstDay: number;
  installedAt: Date | null;
  /** Check-in time per cohort day. */
  checkIns: Map<number, Date>;
  cells: ReportCell[];
  daysTested: number;
  /** Days that have fully elapsed since this tester's first day. */
  daysDue: number;
};

export type ReportPost = { author: string; isDeveloper: boolean; at: Date; body: string; replies: ReportPost[] };

export type AppReport = {
  generatedAt: Date;
  app: { id: string; name: string; packageName: string; developer: string };
  cohort: {
    phase: CohortPhase;
    day: number;
    totalDays: number;
    formedAt: Date;
    testingStartsAt: Date;
    endsAt: Date;
    completedAt: Date | null;
  };
  testers: ReportTester[];
  totals: {
    testers: number;
    replacements: number;
    installed: number;
    fourteenPlus: number;
    checkIns: number;
    feedback: number;
  };
  feedbackByDay: { day: number; posts: (ReportPost & { day: number })[] }[];
  questions: ReportPost[];
};

/**
 * Everything the testing report shows for one app. Null unless the user owns the app and it has
 * been in a cohort (non-owners get the same null, so the page can't reveal other apps).
 */
export async function getAppReport(userId: string, appId: string): Promise<AppReport | null> {
  const [row] = await db
    .select({ app, cohort, developer: user.name })
    .from(app)
    .innerJoin(cohortMember, eq(cohortMember.appId, app.id))
    .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
    .innerJoin(user, eq(user.id, app.ownerId))
    .where(and(eq(app.id, appId), eq(app.ownerId, userId)))
    .limit(1);
  if (!row) return null;
  const { app: a, cohort: c } = row;
  const now = serverNow();
  const phase = cohortPhase(c.formedAt, now);
  const done = phase.phase === "completed" || !!c.completedAt;
  const currentDay = done ? TEST_DAYS + 1 : phase.phase === "testing" ? phase.day : 0;

  const [members, installs, checkIns, posts] = await Promise.all([
    db
      .select({ member: cohortMember, name: user.name })
      .from(cohortMember)
      .innerJoin(user, eq(user.id, cohortMember.userId))
      .where(eq(cohortMember.cohortId, c.id))
      .orderBy(asc(cohortMember.isReplacement), asc(cohortMember.joinedAt), asc(user.name)),
    db
      .select({ testerId: cohortInstall.testerId, at: cohortInstall.installedAt })
      .from(cohortInstall)
      .where(and(eq(cohortInstall.cohortId, c.id), eq(cohortInstall.appId, a.id))),
    db
      .select({ testerId: checkIn.testerId, day: checkIn.day, at: checkIn.createdAt })
      .from(checkIn)
      .where(and(eq(checkIn.cohortId, c.id), eq(checkIn.appId, a.id))),
    db
      .select({ post: threadPost })
      .from(threadPost)
      .where(and(eq(threadPost.cohortId, c.id), eq(threadPost.appId, a.id)))
      .orderBy(asc(threadPost.createdAt)),
  ]);

  const installAt = new Map(installs.map((r) => [r.testerId, r.at]));
  const daysBy = new Map<string, Map<number, Date>>();
  for (const r of checkIns) {
    const m = daysBy.get(r.testerId) ?? new Map<number, Date>();
    m.set(r.day, r.at);
    daysBy.set(r.testerId, m);
  }

  // Testers are every cohort member except the developer. Labels keep the report free of emails.
  const labels = new Map<string, string>();
  const testers: ReportTester[] = members
    .filter((m) => m.member.userId !== a.ownerId)
    .map(({ member, name }, i) => {
      const label = `T${String(i + 1).padStart(2, "0")}`;
      const display = `${label} ${firstName(name)}`;
      labels.set(member.userId, display);
      const firstDay = firstAccountableDay(c.formedAt, member.joinedAt);
      const days = daysBy.get(member.userId) ?? new Map<number, Date>();
      const cells: ReportCell[] = [];
      for (let d = 1; d <= TEST_DAYS; d++) {
        if (days.has(d)) cells.push("done");
        else if (d < firstDay) cells.push("not-joined");
        else if (d < currentDay) cells.push("missed");
        else if (d === currentDay) cells.push("today");
        else cells.push("upcoming");
      }
      return {
        label,
        name: firstName(name),
        isReplacement: member.isReplacement,
        status: member.status,
        joinedAt: member.joinedAt,
        firstDay,
        installedAt: installAt.get(member.userId) ?? null,
        checkIns: days,
        cells,
        daysTested: days.size,
        daysDue: Math.max(0, Math.min(TEST_DAYS, currentDay - 1) - firstDay + 1),
      };
    });

  const author = (id: string) => (id === a.ownerId ? "Developer" : (labels.get(id) ?? "Cohort member"));
  const toPost = (p: (typeof posts)[number]["post"]): ReportPost => ({
    author: author(p.authorId),
    isDeveloper: p.authorId === a.ownerId,
    at: p.createdAt,
    body: p.body,
    replies: [],
  });
  const top = new Map<string, ReportPost & { day: number | null }>();
  for (const { post } of posts) if (!post.parentId) top.set(post.id, { ...toPost(post), day: post.feedbackDay });
  for (const { post } of posts) if (post.parentId) top.get(post.parentId)?.replies.push(toPost(post));

  const byDay = new Map<number, (ReportPost & { day: number })[]>();
  const questions: ReportPost[] = [];
  for (const t of top.values()) {
    if (t.day == null) questions.push(t);
    else byDay.set(t.day, [...(byDay.get(t.day) ?? []), { ...t, day: t.day }]);
  }

  return {
    generatedAt: new Date(now),
    app: { id: a.id, name: a.name, packageName: a.packageName, developer: firstName(row.developer) },
    cohort: {
      phase: done ? "completed" : phase.phase,
      day: phase.day,
      totalDays: TEST_DAYS,
      formedAt: c.formedAt,
      testingStartsAt: new Date(phase.testingStartsAt),
      endsAt: new Date(phase.endsAt),
      completedAt: c.completedAt,
    },
    testers,
    totals: {
      testers: testers.length,
      replacements: testers.filter((t) => t.isReplacement).length,
      installed: testers.filter((t) => t.installedAt).length,
      fourteenPlus: testers.filter((t) => t.daysTested >= 14).length,
      checkIns: checkIns.length,
      feedback: [...byDay.values()].reduce((n, l) => n + l.length, 0),
    },
    feedbackByDay: [...byDay.entries()].sort(([x], [y]) => x - y).map(([day, list]) => ({ day, posts: list })),
    questions,
  };
}

/** The check-in matrix as CSV (one row per tester, one column per day). */
export function reportCsv(r: AppReport) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const iso = (d: Date | null) => (d ? d.toISOString() : "");
  const head = ["Tester", "Replacement", "Joined (UTC)", "First day", "Installed (UTC)", "Days tested"];
  for (let d = 1; d <= r.cohort.totalDays; d++) head.push(`Day ${d}`);
  const lines = [head.join(",")];
  for (const t of r.testers) {
    const row = [`${t.label} ${t.name}`, t.isReplacement ? "yes" : "no", iso(t.joinedAt), String(t.firstDay), iso(t.installedAt), String(t.daysTested)];
    for (let d = 1; d <= r.cohort.totalDays; d++) {
      const at = t.checkIns.get(d);
      const cell = t.cells[d - 1];
      row.push(at ? iso(at) : cell === "missed" ? "missed" : cell === "not-joined" ? "not joined" : "");
    }
    lines.push(row.map(esc).join(","));
  }
  return lines.join("\n");
}
