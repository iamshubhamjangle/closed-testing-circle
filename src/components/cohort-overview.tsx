"use client";

import { ArrowRight, CalendarCheck, MessagesSquare, PackageCheck, Users } from "lucide-react";
import Link from "next/link";
import { Countdown } from "@/components/countdown";
import { buttonVariants } from "@/components/ui/button";
import type { CohortSummary } from "@/lib/cohorts";
import { cn } from "@/lib/utils";

/** Owner overview of their current cohort, for Dashboard and My Apps. */
export function CohortOverview({ summary: s, className }: { summary: CohortSummary; className?: string }) {
  const prep = s.phase === "prep";
  const done = s.phase === "completed";

  const stats = [
    prep
      ? { icon: PackageCheck, label: "Apps installed", value: `${s.installed}/${s.installTarget}`, ok: s.prepDone }
      : { icon: CalendarCheck, label: "Your check-in today", value: done ? "Finished" : `${s.checkedToday}/${s.todayTarget}`, ok: done || s.checkedToday >= s.todayTarget },
    s.appId
      ? { icon: Users, label: "Testers on your app today", value: prep || done ? "–" : `${s.testersOnMyAppToday}/${s.todayTarget}`, ok: false }
      : { icon: Users, label: "Your role", value: "Replacement", ok: false },
    { icon: MessagesSquare, label: "New in threads", value: String(s.unreadTotal), ok: false },
  ];

  return (
    <section
      aria-labelledby="cohort-overview"
      className={cn("relative overflow-hidden rounded-2xl bg-panel p-5 text-panel-foreground sm:p-6", className)}
    >
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />
      <div className="relative space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-panel-foreground/70">
              {s.appName ? `Cohort for ${s.appName}` : "Your cohort"}
            </p>
            <h2 id="cohort-overview" className="font-display text-2xl font-bold text-panel-foreground">
              {prep ? "Prep: install everyone's app" : done ? "Cycle complete" : `Day ${s.day} of ${s.totalDays}`}
            </h2>
            <p className="text-sm text-panel-foreground/80">
              {prep && s.nextAt ? (
                <>
                  Day 1 starts in <Countdown to={s.nextAt} serverNow={s.serverNow} className="font-semibold tabular" />
                </>
              ) : !done && s.nextAt ? (
                <>
                  Day {s.day} ends in <Countdown to={s.nextAt} serverNow={s.serverNow} className="font-semibold tabular" />
                </>
              ) : (
                "All 15 days are done. Thanks for testing."
              )}
              {s.missedDays > 0 && !done && ` · ${s.missedDays} missed day${s.missedDays === 1 ? "" : "s"}`}
            </p>
          </div>
          <Link href="/testing" className={buttonVariants({ variant: "panel", className: "w-full sm:w-fit" })}>
            Open Testing <ArrowRight aria-hidden />
          </Link>
        </div>

        {!prep && (
          <ol className="flex gap-1" aria-label={`Day ${s.day} of ${s.totalDays}`}>
            {Array.from({ length: s.totalDays }, (_, i) => (
              <li
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  i + 1 < s.day || done ? "bg-signal" : i + 1 === s.day ? "bg-panel-foreground" : "bg-panel-foreground/20",
                )}
              />
            ))}
          </ol>
        )}

        <dl className="grid gap-2 sm:grid-cols-3">
          {stats.map(({ icon: Icon, label, value, ok }) => (
            <div key={label} className="flex items-center gap-3 rounded-xl bg-panel-foreground/8 px-3 py-2.5">
              <Icon className={cn("size-4 shrink-0", ok ? "text-signal" : "text-panel-foreground/70")} aria-hidden />
              <div className="min-w-0">
                <dt className="truncate text-xs text-panel-foreground/70">{label}</dt>
                <dd className="font-display text-lg font-semibold tabular leading-tight">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
