import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { cohortInstall, cohortMember } from "@/db/schema";
import { getApiSession, invalid, unauthorized } from "@/lib/api";
import { getAppCohortAccess } from "@/lib/cohorts";
import { cohortError } from "@/lib/cohort-api";
import { installSchema } from "@/lib/validators";

/** Tick or untick "Installed" for another member's app. */
export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const parsed = installSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  const { appId, installed } = parsed.data;
  const me = session.user.id;

  const access = await getAppCohortAccess(me, appId);
  const denied = cohortError(access, me, { allowCompleted: false });
  if (denied) return denied;

  if (installed) {
    await db
      .insert(cohortInstall)
      .values({ cohortId: access!.cohort.id, testerId: me, appId })
      .onConflictDoNothing();
  } else {
    await db.delete(cohortInstall).where(and(eq(cohortInstall.testerId, me), eq(cohortInstall.appId, appId)));
    // "Done" means everything is installed; unticking one reopens prep for this member.
    await db.update(cohortMember).set({ prepDoneAt: null }).where(eq(cohortMember.id, access!.member.id));
  }
  return NextResponse.json({ ok: true });
}
