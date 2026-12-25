import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiSession, invalid, isUniqueViolation, notFound, packageTaken, unauthorized } from "@/lib/api";
import { deleteDraft, updateDraft } from "@/lib/app-setup";
import { appSchema } from "@/lib/validators";

/** Edit the details of an app that is still being set up. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/apps/[appId]">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return notFound();

  const parsed = appSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  try {
    const result = await updateDraft(session.user.id, appId, parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ app: result.value });
  } catch (err) {
    if (isUniqueViolation(err, "package_name")) return packageTaken();
    throw err;
  }
}

/** Delete an app that is still a draft. Matching apps have to be removed from matching first. */
export async function DELETE(req: Request, ctx: RouteContext<"/api/apps/[appId]">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return notFound();

  const result = await deleteDraft(session.user.id, appId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
