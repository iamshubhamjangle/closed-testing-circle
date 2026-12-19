import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { user } from "@/db/schema";
import { getApiSession, invalid, isUniqueViolation, unauthorized } from "@/lib/api";
import { onboardingSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();

  const parsed = onboardingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  try {
    await db
      .update(user)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(user.id, session.user.id));
  } catch (err) {
    if (isUniqueViolation(err, "username")) {
      return NextResponse.json(
        { error: "Invalid input", fields: { username: "That username is taken" } },
        { status: 409 },
      );
    }
    throw err;
  }
  return NextResponse.json({ ok: true });
}
