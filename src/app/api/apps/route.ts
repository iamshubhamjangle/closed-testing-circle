import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app } from "@/db/schema";
import { getApiSession, invalid, isUniqueViolation, packageTaken, unauthorized } from "@/lib/api";
import { getDraftSetups } from "@/lib/app-setup";
import { conflict } from "@/lib/cohort-api";
import { ensureCohortsUpToDate, getCohortSummary, getMembership } from "@/lib/cohorts";
import { countPeersFound } from "@/lib/matchmaking";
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
  const setups = await getDraftSetups(apps);
  // While the user is in a running cohort (as an owner or a replacement), new apps are blocked.
  return NextResponse.json({
    apps: apps.map((a) => ({ ...a, setup: setups.get(a.id) ?? null })),
    found,
    cohort,
    canAddApp: !cohort,
  });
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

  try {
    // A new app is a draft until its Play Console setup is done; api/apps/[appId]/join moves it on.
    const [created] = await db
      .insert(app)
      .values({ ...parsed.data, ownerId: session.user.id, status: "draft" })
      .returning();
    return NextResponse.json({ app: created }, { status: 201 });
  } catch (err) {
    if (isUniqueViolation(err, "package_name")) return packageTaken();
    throw err;
  }
}
