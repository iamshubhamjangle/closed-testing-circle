import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiSession, notFound, unauthorized } from "@/lib/api";
import { finishSetup, removeFromMatching } from "@/lib/app-setup";
import { ensureCohortsUpToDate } from "@/lib/cohorts";

/** Finish setup and enter matchmaking. Refused until every Play Console step is ticked. */
export async function POST(req: Request, ctx: RouteContext<"/api/apps/[appId]/join">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return notFound();

  await ensureCohortsUpToDate();
  const result = await finishSetup(session.user.id, appId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ status: result.value });
}

/** Undo joining: take the app out of matchmaking or the queue, back to a draft. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/apps/[appId]/join">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return notFound();

  const result = await removeFromMatching(session.user.id, appId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.value);
}
