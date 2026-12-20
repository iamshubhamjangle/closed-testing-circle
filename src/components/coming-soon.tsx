import type { LucideIcon } from "lucide-react";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/page-header";

export function ComingSoon({
  title,
  description,
  icon: Icon = Sparkles,
  points,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  /** What will appear here, in plain words. */
  points?: string[];
}) {
  return (
    <>
      <PageHeader title={title} />
      <div className="relative overflow-hidden rounded-2xl border bg-card p-6 sm:p-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
            <Icon className="size-6" aria-hidden />
          </span>
          <div className="space-y-2">
            <p className="inline-flex items-center gap-2 font-display text-xl font-semibold">
              Coming soon
              <span className="rounded-full bg-signal px-2 py-0.5 font-sans text-[0.7rem] font-semibold text-signal-foreground">
                In progress
              </span>
            </p>
            <p className="max-w-[52ch] text-sm text-muted-foreground">{description}</p>
            {points && (
              <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
