"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { authClient } from "@/lib/auth-client";

/** Header call to action: Dashboard when signed in, otherwise Google sign-in. */
export function AuthCta() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <div className="h-8 w-24" aria-hidden />;
  if (data) return <Link href="/dashboard" className={buttonVariants({ size: "default" })}>Dashboard</Link>;
  return <GoogleSignInButton size="default" label="Sign in" />;
}
