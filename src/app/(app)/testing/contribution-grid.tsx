"use client";

import { DAY_MS, MISSED_DAYS_LIMIT, PREP_MS } from "@/lib/cohort-phase";
import type { CohortView } from "@/lib/cohorts";
import { cn } from "@/lib/utils";

type Props = {
  cohort: Pick<CohortView["cohort"], "phase" | "day" | "totalDays" | "formedAt">;
  history: CohortView["history"];
  me: Pick<CohortView["me"], "missedDays" | "firstDay">;
  className?: string;
};

// Four shades of the theme's success colour, like GitHub's contribution graph.
const LEVELS = ["bg-success/30", "bg-success/55", "bg-success/80", "bg-success"] as const;

/** Share of the cohort's apps tested that day, as a shade from 1 to 4. */
function level(done: number, target: number) {
  return Math.min(4, Math.max(1, Math.ceil((done / Math.max(1, target)) * 4)));
}

/** "Your daily testing contribution": one square per cohort day, filled on days you checked in. */
export function ContributionGrid({ cohort, history, me, className }: Props) {
  const { phase, day, totalDays, formedAt } = cohort;
  const dayOne = new Date(formedAt).getTime() + PREP_MS;
  const fmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  const lastElapsed = phase === "completed" ? totalDays : phase === "testing" ? day : 0;

  const activeDays = history.filter((h) => h.done > 0).length;
  const tests = history.reduce((n, h) => n + h.done, 0);

  return (
    <section aria-labelledby="contribution" className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5", className)}>
      <div className="space-y-0.5">
        <h2 id="contribution" className="font-display text-lg font-semibold leading-tight">
          Your daily testing contribution
        </h2>
        <p className="text-sm text-muted-foreground tabular">
          {activeDays} of {totalDays} days, {tests} {tests === 1 ? "test" : "tests"}
        </p>
      </div>

      <ol className="grid grid-cols-15 gap-1" aria-label={`Check-ins for days 1 to ${totalDays}`}>
        {Array.from({ length: totalDays }, (_, i) => {
          const d = i + 1;
          const h = history.find((x) => x.day === d);
          const date = fmt.format(new Date(dayOne + i * DAY_MS));
          const isToday = phase === "testing" && d === day;
          const future = d > lastElapsed;
          const beforeJoin = d < me.firstDay && !h?.done;
          const checked = !!h && h.done > 0;
          const missed = !future && !isToday && !beforeJoin && !checked;

          const label = checked
            ? `Day ${d}, ${date}: tested ${h.done} of ${h.target} apps`
            : isToday
              ? `Day ${d}, ${date}: today, no check-in yet`
              : future
                ? `Day ${d}, ${date}: upcoming`
                : beforeJoin
                  ? `Day ${d}, ${date}: before you joined`
                  : `Day ${d}, ${date}: no check-in`;

          // Keep tooltips inside the card at both ends of the row.
          const align = i < 3 ? "left-0" : i > totalDays - 4 ? "right-0" : "left-1/2 -translate-x-1/2";

          return (
            <li key={d} className="group relative">
              <span
                role="img"
                tabIndex={0}
                aria-label={label}
                className={cn(
                  "block aspect-square w-full rounded-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  checked && LEVELS[level(h.done, h.target) - 1],
                  missed && "bg-muted ring-1 ring-destructive/45 ring-inset",
                  isToday && !checked && "bg-card ring-2 ring-primary ring-inset",
                  isToday && checked && "ring-2 ring-primary ring-offset-1 ring-offset-card",
                  future && "bg-muted/50",
                  beforeJoin && !future && "bg-[repeating-linear-gradient(135deg,var(--muted)_0_3px,transparent_3px_6px)]",
                )}
              />
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute bottom-full z-20 mb-2 w-max max-w-[14rem] rounded-md bg-inverse px-2 py-1 text-xs font-medium text-inverse-foreground opacity-0 shadow-md transition-opacity",
                  "group-hover:opacity-100 group-focus-within:opacity-100",
                  align,
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5" aria-hidden>
          Less
          <span className="size-3 rounded-[3px] bg-muted/50" />
          {LEVELS.map((c) => (
            <span key={c} className={cn("size-3 rounded-[3px]", c)} />
          ))}
          More
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-muted ring-1 ring-destructive/45 ring-inset" aria-hidden />
          {me.missedDays > 0 ? `${me.missedDays} missed (${MISSED_DAYS_LIMIT} marks you inactive)` : "Missed"}
        </span>
      </div>
    </section>
  );
}
