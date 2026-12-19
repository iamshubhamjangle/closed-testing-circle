import Link from "next/link";
import { cn } from "@/lib/utils";

/** Sixteen dots in a ring; one is you. */
export function LogoMark({ className }: { className?: string }) {
  const dots = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    return { x: 12 + Math.cos(a) * 9, y: 12 + Math.sin(a) * 9, you: i === 0 };
  });
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} aria-hidden>
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.x.toFixed(2)}
          cy={d.y.toFixed(2)}
          r={d.you ? 2.1 : 1.25}
          fill={d.you ? "var(--signal)" : "currentColor"}
        />
      ))}
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("flex items-center gap-2 text-foreground", className)}>
      <LogoMark />
      <span className="font-display text-base font-semibold tracking-tight whitespace-nowrap">Closed Testing Circle</span>
    </Link>
  );
}
