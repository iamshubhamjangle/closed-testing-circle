import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { app } from "@/db/schema";
import { getApiSession, invalid, isUniqueViolation, unauthorized } from "@/lib/api";
import { appSchema } from "@/lib/validators";

export async function GET(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const apps = await db
    .select()
    .from(app)
    .where(eq(app.ownerId, session.user.id))
    .orderBy(desc(app.createdAt));
  return NextResponse.json({ apps });
}

export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const parsed = appSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  try {
    const [created] = await db
      .insert(app)
      .values({
        ...parsed.data,
        ownerId: session.user.id,
        // Zod guarantees every required field is present, so the app is ready
        // to join matchmaking. (Matchmaking itself comes in a later slice.)
        status: "ready",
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
