import { and, count, eq, isNotNull, ne } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app, cohortInstall, cohortMember } from "@/db/schema";
import { getApiSession, unauthorized } from "@/lib/api";
import { conflict, forbidden } from "@/lib/cohort-api";
import { getMembership, serverNow } from "@/lib/cohorts";
import { cohortPhase } from "@/lib/cohort-phase";

/** Confirm every other member's app is installed. */
export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const me = session.user.id;

  const membership = await getMembership(me);
  if (!membership || membership.member.status === "dropped") return forbidden("You're not in a cohort");
  const { cohort, member } = membership;
  if (cohortPhase(cohort.formedAt, serverNow()).phase === "completed") return conflict("This cohort has finished");

  const [[apps], [installed]] = await Promise.all([
    db
      .select({ n: count() })
      .from(cohortMember)
      .innerJoin(app, eq(app.id, cohortMember.appId))
      .where(and(eq(cohortMember.cohortId, cohort.id), isNotNull(cohortMember.appId), ne(cohortMember.userId, me), ne(app.status, "dropped"))),
    db
      .select({ n: count() })
      .from(cohortInstall)
      .where(and(eq(cohortInstall.cohortId, cohort.id), eq(cohortInstall.testerId, me))),
  ]);
  if (installed.n < apps.n) {
    return conflict(`Install all ${apps.n} apps first (${installed.n} ticked so far)`);
  }

  await db.update(cohortMember).set({ prepDoneAt: new Date(serverNow()) }).where(eq(cohortMember.id, member.id));
  return NextResponse.json({ ok: true });
}
