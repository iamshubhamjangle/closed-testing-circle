"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

/** Header call to action: Dashboard when signed in, otherwise Google sign-in. */
export function AuthCta() {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <div className="h-10 w-28" aria-hidden />;
  if (data) return <Link href="/dashboard" className={buttonVariants({ size: "default" })}>Dashboard</Link>;
  return <GoogleSignInButton size="default" label="Sign in" />;
}

/**
 * Page call to action: "Go to dashboard" when signed in, otherwise the Google sign-in button.
 * Keeps the same footprint while the session loads so the layout doesn't jump.
 */
export function SignInOrDashboard({
  className,
  label,
  size = "lg",
}: {
  className?: string;
  label?: string;
  size?: "default" | "lg";
}) {
  const { data, isPending } = authClient.useSession();
  if (isPending) return <div className={cn("h-11 w-56 max-w-full", className)} aria-hidden />;
  if (data) {
    return (
      <Link href="/dashboard" className={buttonVariants({ size, className })}>
        Go to dashboard <ArrowRight data-icon="inline-end" />
      </Link>
    );
  }
  return <GoogleSignInButton className={className} label={label} size={size} />;
}
