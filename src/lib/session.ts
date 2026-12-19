import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/** For pages: signed in and onboarded, otherwise redirect. */
export async function requireOnboardedUser() {
  const session = await getSession();
  if (!session) redirect("/");
  if (!session.user.username || !session.user.lowestAndroidVersion) redirect("/onboarding");
  return session.user as typeof session.user & { username: string; lowestAndroidVersion: number };
}
