import { and, asc, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { threadPost, threadRead, user } from "@/db/schema";
import { getApiSession, invalid, unauthorized } from "@/lib/api";
import { cohortError, conflict } from "@/lib/cohort-api";
import { getAppCohortAccess, type ThreadDTO, type ThreadPostDTO } from "@/lib/cohorts";
import { threadPostSchema } from "@/lib/validators";

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "Member";

/** Every thread on an app, oldest reply first. Readable by any member of the app's cohort. */
export async function GET(req: Request, ctx: RouteContext<"/api/cohort/apps/[appId]/threads">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const me = session.user.id;

  const access = await getAppCohortAccess(me, appId);
  const denied = cohortError(access, me, { allowCompleted: true, allowOwnApp: true, allowDroppedApp: true });
  if (denied) return denied;

  const rows = await db
    .select({ post: threadPost, authorName: user.name })
    .from(threadPost)
    .innerJoin(user, eq(user.id, threadPost.authorId))
    .where(and(eq(threadPost.appId, appId), eq(threadPost.cohortId, access!.cohort.id)))
    .orderBy(asc(threadPost.createdAt));

  const toDTO = (r: (typeof rows)[number]): ThreadPostDTO => ({
    id: r.post.id,
    body: r.post.body,
    createdAt: r.post.createdAt.toISOString(),
    author: r.post.authorId === me ? "You" : firstName(r.authorName),
    isAppOwner: r.post.authorId === access!.appOwnerId,
    isMe: r.post.authorId === me,
    feedbackDay: r.post.feedbackDay,
  });
  const threads = new Map<string, ThreadDTO>();
  for (const r of rows) if (!r.post.parentId) threads.set(r.post.id, { ...toDTO(r), replies: [] });
  for (const r of rows) if (r.post.parentId) threads.get(r.post.parentId)?.replies.push(toDTO(r));

  // Opening the threads marks them read.
  await db
    .insert(threadRead)
    .values({ userId: me, appId })
    .onConflictDoUpdate({ target: [threadRead.userId, threadRead.appId], set: { lastReadAt: sql`now()` } });

  // Newest conversation first.
  return NextResponse.json({ threads: [...threads.values()].reverse() });
}

/** Start a thread, or reply to one (replies are one level deep). */
export async function POST(req: Request, ctx: RouteContext<"/api/cohort/apps/[appId]/threads">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const parsed = threadPostSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);
  const me = session.user.id;

  const access = await getAppCohortAccess(me, appId);
  const denied = cohortError(access, me, { allowOwnApp: true });
  if (denied) return denied;

  const { body, parentId } = parsed.data;
  if (parentId) {
    const [parent] = await db
      .select({ appId: threadPost.appId, parentId: threadPost.parentId })
      .from(threadPost)
      .where(eq(threadPost.id, parentId))
      .limit(1);
    if (!parent || parent.appId !== appId) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    if (parent.parentId) return conflict("Replies can't be nested; reply to the thread instead");
  }

  const [post] = await db
    .insert(threadPost)
    .values({ cohortId: access!.cohort.id, appId, authorId: me, parentId: parentId ?? null, body })
    .returning({ id: threadPost.id });
  return NextResponse.json({ id: post.id }, { status: 201 });
}
