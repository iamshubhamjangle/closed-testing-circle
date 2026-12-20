import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiSession, invalid, unauthorized } from "@/lib/api";
import { getReplacements, joinAsReplacement } from "@/lib/replacements";

/** Running cohorts with open spots, and whether the caller can take one. */
export async function GET(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  return NextResponse.json(await getReplacements(session.user.id));
}

const joinSchema = z.object({ cohortId: z.uuid() });

/** Join a cohort as a replacement tester. */
export async function POST(req: Request) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const parsed = joinSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  const result = await joinAsReplacement(session.user.id, parsed.data.cohortId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true }, { status: 201 });
}
