import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/** For pages: must be signed in, otherwise back to the landing page. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/");
  return session.user;
}
