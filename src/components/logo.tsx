import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * The circle closes on you: a ring with one opening, your dot sitting in it, and a check
 * for a finished test inside. Drawn with theme tokens, so it recolours with every theme.
 * Strokes are sized to stay crisp from 16px up.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      {/* Ring, open at the top right (from -80deg round to -10deg). */}
      <path
        d="M25.36 14.35A9.5 9.5 0 1 1 17.65 6.64"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="stroke-primary-foreground"
      />
      {/* You, closing the circle. */}
      <circle cx="22.72" cy="9.28" r="3.4" strokeWidth="1.6" className="fill-signal stroke-primary" />
      {/* Tested. */}
      <path
        d="M12 16.4l2.9 2.8 5.1-5.9"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-primary-foreground"
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  compactOnMobile = false,
}: {
  href?: string;
  className?: string;
  /** Hide the wordmark on small screens (app header, where space is tight). */
  compactOnMobile?: boolean;
}) {
  return (
    <Link href={href} className={cn("flex items-center gap-2.5 text-foreground", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-[1.05rem] font-bold whitespace-nowrap",
          compactOnMobile && "hidden sm:inline",
        )}
      >
        Closed Testing Circle
      </span>
    </Link>
  );
}
