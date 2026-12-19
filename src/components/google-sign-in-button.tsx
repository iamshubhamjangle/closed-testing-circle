"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function GoogleSignInButton({
  className,
  variant = "default",
  size = "lg",
  label = "Continue with Google",
}: {
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <Button
      size={size}
      variant={variant}
      className={className}
      disabled={pending}
      onClick={async () => {
        setPending(true);
        // New users are sent on to onboarding by the dashboard layout.
        await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
        setPending(false);
      }}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
        <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.4 12 2.4 6.9 2.4 2.8 6.5 2.8 12s4.1 9.6 9.2 9.6c5.3 0 8.8-3.7 8.8-9 0-.6-.1-1.1-.2-1.5H12z" />
      </svg>
      {pending ? "Redirecting…" : label}
    </Button>
  );
}
