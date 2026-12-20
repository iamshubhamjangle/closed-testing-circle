import { NextResponse } from "next/server";
import { db } from "@/db";
import { checkIn } from "@/db/schema";
import { getApiSession, invalid, unauthorized } from "@/lib/api";
import { cohortError, conflict } from "@/lib/cohort-api";
import { syncFeedbackThreads } from "@/lib/cohort-core";
import { getAppCohortAccess, serverNow } from "@/lib/cohorts";
import { MIN_FEEDBACK_CHARS, TEST_DAYS, cohortPhase } from "@/lib/cohort-phase";
import { checkInSchema } from "@/lib/validators";

/** Mark another member's app "Tested today", with optional feedback (mandatory on the last day). */
export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const parsed = checkInSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  const { appId, feedback } = parsed.data;
  const me = session.user.id;

  const access = await getAppCohortAccess(me, appId);
  const denied = cohortError(access, me);
  if (denied) return denied;

  const phase = cohortPhase(access!.cohort.formedAt, serverNow());
  if (phase.phase !== "testing") return conflict("Check-ins open on Day 1");

  if (phase.day === TEST_DAYS && (feedback?.length ?? 0) < MIN_FEEDBACK_CHARS) {
    return NextResponse.json(
      {
        error: "Invalid input",
        fields: { feedback: `Feedback is required on the last day (at least ${MIN_FEEDBACK_CHARS} characters)` },
      },
      { status: 400 },
    );
  }

  const [row] = await db
    .insert(checkIn)
    .values({ cohortId: access!.cohort.id, testerId: me, appId, day: phase.day, feedback: feedback ?? null })
    .onConflictDoUpdate({
      target: [checkIn.testerId, checkIn.appId, checkIn.day],
      set: { feedback: feedback ?? null },
    })
    .returning({ id: checkIn.id });
  // Feedback shows up in the app's threads, marked as feedback.
  await syncFeedbackThreads(db, { checkInId: row.id });
  return NextResponse.json({ ok: true, day: phase.day });
}
