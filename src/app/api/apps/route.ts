import { and, desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app } from "@/db/schema";
import { getApiSession, invalid, isUniqueViolation, unauthorized } from "@/lib/api";
import { ACTIVE_STATUSES, countPeersFound } from "@/lib/matchmaking";
import { appSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const apps = await db
    .select()
    .from(app)
    .where(eq(app.ownerId, session.user.id))
    .orderBy(desc(app.createdAt));
  return NextResponse.json({ apps, found: await countPeersFound(session.user.id) });
}

export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const parsed = appSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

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
