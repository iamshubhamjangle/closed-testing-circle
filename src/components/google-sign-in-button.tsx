"use client";

import { Roboto } from "next/font/google";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

// Google's sign-in branding uses Roboto Medium for the label.
const roboto = Roboto({ weight: "500", subsets: ["latin"], display: "swap" });

/** The official four-colour Google "G". Brand colours are fixed by Google, so they are not theme tokens. */
export function GoogleG({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-5 shrink-0", className)} aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * Sign-in button following Google's branding guidelines: the light style (white fill,
 * #747775 outline, #1F1F1F text) on light themes and the dark style (#131314 fill,
 * #8E918F outline, #E3E3E3 text) on dark themes, with the unaltered G and Roboto Medium.
 */
export function GoogleSignInButton({
  className,
  size = "lg",
  label = "Continue with Google",
}: {
  className?: string;
  size?: "default" | "lg";
  label?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signIn.social({ provider: "google", callbackURL: "/dashboard" });
        setPending(false);
      }}
      className={cn(
        roboto.className,
        "inline-flex shrink-0 items-center justify-center gap-3 rounded-full border whitespace-nowrap transition-colors outline-none select-none",
        "border-[#747775] bg-white text-[#1f1f1f] hover:bg-[#f2f2f2] active:bg-[#e8e8e8]",
        "dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:hover:bg-[#1f1f20] dark:active:bg-[#2a2a2b]",
        "focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-60",
        size === "lg" ? "h-11 pr-5 pl-4 text-[15px]" : "h-10 pr-4 pl-3 text-sm",
        className,
      )}
    >
      <GoogleG />
      <span>{pending ? "Redirecting…" : label}</span>
    </button>
  );
}
