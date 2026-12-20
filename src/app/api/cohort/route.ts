import { NextResponse } from "next/server";
import { getApiSession, unauthorized } from "@/lib/api";
import { getCohortView, hasAppMatching, listReportApps } from "@/lib/cohorts";

/**
 * The caller's running cohort, or null when they aren't in one. Without a running cohort it also
 * returns what the empty state needs: reports for past cohorts and whether an app is matching.
 */
export async function GET(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const me = session.user.id;
  const cohort = await getCohortView(me);
  if (cohort) return NextResponse.json({ cohort });
  const [reports, matching] = await Promise.all([listReportApps(me), hasAppMatching(me)]);
  return NextResponse.json({ cohort: null, reports, matching });
}
