import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiSession, invalid, notFound, unauthorized } from "@/lib/api";
import { updateSetup } from "@/lib/app-setup";
import { setupPatchSchema } from "@/lib/validators";

/** Save onboarding progress: ticked Play Console steps and the testers' Google Group. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/apps/[appId]/setup">) {
  const session = await getApiSession(req);
  if (!session) return unauthorized();
  const { appId } = await ctx.params;
  if (!z.uuid().safeParse(appId).success) return notFound();

  const parsed = setupPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return invalid(parsed.error);

  const result = await updateSetup(session.user.id, appId, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ setup: result.value });
}
