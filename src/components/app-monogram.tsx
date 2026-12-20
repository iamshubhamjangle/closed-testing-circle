import { cn } from "@/lib/utils";

// Stand-in for an app icon until real icons exist. The colour is stable per package name.
const TONES = [
  "bg-primary text-primary-foreground",
  "bg-signal text-signal-foreground",
  "bg-panel text-panel-foreground",
  "bg-accent text-accent-foreground",
  "bg-success-soft text-success-foreground",
  "bg-warning-soft text-warning-foreground",
];

export function AppMonogram({ name, seed, className }: { name: string; seed: string; className?: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl font-display text-lg font-bold",
        TONES[h % TONES.length],
        className,
      )}
    >
      {name.trim().slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}
