import "server-only";
import { NextResponse } from "next/server";
import type { getAppCohortAccess } from "./cohorts";
import { cohortPhase } from "./cohort-phase";
import { serverNow } from "./cohort-core";

type Access = Awaited<ReturnType<typeof getAppCohortAccess>>;

export function forbidden(message = "You're not a member of this app's cohort") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function conflict(message: string) {
  return NextResponse.json({ error: message }, { status: 409 });
}

/**
 * Shared checks for acting on another member's app: the caller must be in the app's cohort,
 * not dropped, not acting on their own app, and (unless allowed) the cohort must still be running.
 */
export function cohortError(
  access: Access,
  userId: string,
  {
    allowCompleted = false,
    allowOwnApp = false,
    allowDroppedApp = false,
  }: { allowCompleted?: boolean; allowOwnApp?: boolean; allowDroppedApp?: boolean } = {},
) {
  if (!access) return forbidden();
  if (access.member.status === "dropped") return forbidden("You've left this cohort");
  if (!allowOwnApp && access.appOwnerId === userId) return conflict("This is your own app");
  if (!allowDroppedApp && access.appDropped) return conflict("This app was dropped from the cohort");
  if (!allowCompleted && (access.cohort.completedAt || cohortPhase(access.cohort.formedAt, serverNow()).phase === "completed")) {
    return conflict("This cohort has finished");
  }
  return null;
}
