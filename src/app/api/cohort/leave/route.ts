import { and, count, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app, cohort, cohortMember } from "@/db/schema";
import { getApiSession, unauthorized } from "@/lib/api";
import { conflict, forbidden } from "@/lib/cohort-api";
import { lock } from "@/lib/cohort-core";
import { getMembership, serverNow } from "@/lib/cohorts";
import { REPLACEMENT_THRESHOLD, cohortPhase } from "@/lib/cohort-phase";

/**
 * Leave a running cohort instead of going quiet. The spot opens for a replacement straight away.
 * An owner's app is pulled from testing (marked dropped, still listed so the cohort knows).
 * Either way the user is free to join another cohort or add apps again.
 */
export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const me = session.user.id;

  const membership = await getMembership(me);
  if (!membership || membership.member.status === "dropped") return forbidden("You're not in a running cohort");
  const { cohort: c, member } = membership;
  const now = serverNow();
  if (cohortPhase(c.formedAt, now).phase === "completed") return conflict("This cohort has finished");

  await db.transaction(async (tx) => {
    await lock(tx);
    await tx.update(cohortMember).set({ status: "dropped" }).where(eq(cohortMember.id, member.id));
    if (member.appId) {
      await tx.update(app).set({ status: "dropped", updatedAt: new Date() }).where(eq(app.id, member.appId));
    }
    const [{ n }] = await tx
      .select({ n: count() })
      .from(cohortMember)
      .where(and(eq(cohortMember.cohortId, c.id), eq(cohortMember.status, "active")));
    if (n <= REPLACEMENT_THRESHOLD) {
      await tx
        .update(cohort)
        .set({ replacementSearchAt: new Date(now) })
        .where(and(eq(cohort.id, c.id), isNull(cohort.replacementSearchAt)));
    }
  });
  return NextResponse.json({ ok: true });
}
