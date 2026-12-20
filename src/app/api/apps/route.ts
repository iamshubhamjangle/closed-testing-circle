import { and, desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app } from "@/db/schema";
import { getApiSession, invalid, isUniqueViolation, unauthorized } from "@/lib/api";
import { conflict } from "@/lib/cohort-api";
import { formCohorts } from "@/lib/cohort-core";
import { ensureCohortsUpToDate, getCohortSummary, getMembership } from "@/lib/cohorts";
import { ACTIVE_STATUSES, countPeersFound } from "@/lib/matchmaking";
import { appSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  // The cohort summary runs lazy maintenance first (forms/finishes cohorts), so read apps after it.
  const cohort = await getCohortSummary(session.user.id);
  const [apps, found] = await Promise.all([
    db.select().from(app).where(eq(app.ownerId, session.user.id)).orderBy(desc(app.createdAt)),
    countPeersFound(session.user.id),
  ]);
  // While the user is in a running cohort (as an owner or a replacement), new apps are blocked.
  return NextResponse.json({ apps, found, cohort, canAddApp: !cohort });
}

export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const parsed = appSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  // No new apps while in a running cohort: they'd queue up or enter a second cohort mid-cycle.
  await ensureCohortsUpToDate();
  if (await getMembership(session.user.id)) {
    return conflict("You're in a running cohort. You can add apps again once it finishes.");
  }

  // Only one of a user's apps is matching or testing at a time; others queue.
  const [active] = await db
    .select({ id: app.id })
    .from(app)
    .where(and(eq(app.ownerId, session.user.id), inArray(app.status, [...ACTIVE_STATUSES, "queued"])))
    .limit(1);

  try {
    const [created] = await db
      .insert(app)
      .values({
        ...parsed.data,
        ownerId: session.user.id,
        // Zod guarantees every required field is present. The first app starts matching;
        // any further app waits in the queue.
        status: active ? "queued" : "in_matchmaking",
      })
      .returning();
    if (created.status === "in_matchmaking") {
      // This may be the 16th member: form the cohort now (race-safe, idempotent).
      const formed = await formCohorts(db);
      if (formed.length) {
        const [fresh] = await db.select({ status: app.status }).from(app).where(eq(app.id, created.id));
        created.status = fresh.status;
      }
    }
    return NextResponse.json({ app: created }, { status: 201 });
  } catch (err) {
    if (isUniqueViolation(err, "package_name")) {
      return NextResponse.json(
        { error: "Invalid input", fields: { packageName: "This package is already registered" } },
        { status: 409 },
      );
    }
    throw err;
  }
}
