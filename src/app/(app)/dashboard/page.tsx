import { count, desc, eq, isNull } from "drizzle-orm";
import { ArrowRight, Plus, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AppMonogram } from "@/components/app-monogram";
import { AppStatusBadge, MatchProgress, SetupProgress } from "@/components/app-status-badge";
import { CohortOverview } from "@/components/cohort-overview";
import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { app, cohort, user } from "@/db/schema";
import { OpenSpots } from "@/components/open-spots";
import { getDraftSetups } from "@/lib/app-setup";
import { getCohortSummary, hasAppMatching } from "@/lib/cohorts";
import { countPeersFound } from "@/lib/matchmaking";
import { isSetupComplete } from "@/lib/play-setup";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const me = await requireUser();

  // All independent reads run at once: each is a round trip to the database, so awaiting them
  // one after another is what made Home slow. The cohort summary also runs the lazy cohort
  // maintenance (forming / finishing cohorts); at worst the counts lag it by one load.
  const [summary, myApps, [members], [testing], [cohorts], found, matching] =
    await Promise.all([
      getCohortSummary(me.id),
      db
        .select()
        .from(app)
        .where(eq(app.ownerId, me.id))
        .orderBy(desc(app.createdAt))
        .limit(4),
      db.select({ n: count() }).from(user),
      db.select({ n: count() }).from(app).where(eq(app.status, "testing")),
      db.select({ n: count() }).from(cohort).where(isNull(cohort.completedAt)),
      countPeersFound(me.id),
      hasAppMatching(me.id),
    ]);
  const inCohort = summary && summary.phase !== "completed";
  const setups = await getDraftSetups(myApps);
  const draft = myApps.find((a) => a.status === "draft");
  const draftReady =
    !!draft && isSetupComplete({ doneSteps: setups.get(draft.id)?.doneSteps ?? [], googleGroupUrl: draft.googleGroupUrl });
  // Free to help: not in a running cohort and no app queued or matching.
  const free = !inCohort && !matching;

  const activity = [
    ["members", members.n],
    ["active cohorts", cohorts.n],
    ["apps being tested", testing.n],
  ] as const;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_19rem] lg:gap-8">
      <div className="min-w-0 space-y-6">
        <header className="space-y-3">
          <h1 className="font-display text-3xl font-bold md:text-[2.75rem] md:leading-[1.05]">
            Welcome, {me.name.split(" ")[0]}
          </h1>
        </header>

        {inCohort ? (
          <CohortOverview summary={summary} />
        ) : (
          free && (
            <section
              aria-labelledby="next"
              className="relative overflow-hidden rounded-2xl bg-panel p-5 text-panel-foreground sm:p-7"
            >
              <div
                className="dot-grid pointer-events-none absolute inset-0 opacity-35"
                aria-hidden
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5">
                  <h2
                    id="next"
                    className="font-display text-2xl font-bold text-panel-foreground"
                  >
                    {draft
                      ? draftReady
                        ? `${draft.name} is ready to match`
                        : `Finish setting up ${draft.name}`
                      : myApps.length === 0
                        ? "Add your first app"
                        : "Ready for another cycle?"}
                  </h2>
                  <p className="max-w-[52ch] text-sm text-panel-foreground/80 sm:text-[0.95rem]">
                    {draftReady
                      ? "Its setup is done. Join matchmaking when you want a cohort."
                      : draft
                      ? "Get your closed test approved by Google, then join matchmaking. Your progress is saved."
                      : myApps.length === 0
                      ? "We'll walk you through Play Console, so your closed test is approved before your cohort starts."
                      : "Add another app to match into a new cohort. Reports for finished cycles are in My Apps."}
                  </p>
                </div>
                <Link
                  href={draft ? `/my-apps/${draft.id}/setup` : "/my-apps"}
                  className={buttonVariants({
                    variant: "panel",
                    size: "lg",
                    className: "w-full sm:w-fit",
                  })}
                >
                  {draft ? (
                    <>
                      {draftReady ? "Review and join" : "Continue setup"} <ArrowRight aria-hidden />
                    </>
                  ) : (
                    <>
                      <Plus aria-hidden /> Add an app
                    </>
                  )}
                </Link>
              </div>
            </section>
          )
        )}

        {free && (
          <section aria-labelledby="missing" className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="space-y-0.5">
                <h2 id="missing" className="font-display text-xl font-semibold">
                  Apps missing testers
                </h2>
                <p className="text-sm text-muted-foreground">
                  These cohorts lost a tester. Step in as a replacement and help
                  them finish.
                </p>
              </div>
              <Link
                href="/replacements"
                className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Replacements <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <OpenSpots variant="home" />
          </section>
        )}

        {myApps.length > 0 && (
          <section aria-labelledby="apps" className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 id="apps" className="font-display text-xl font-semibold">
                Your apps
              </h2>
              <Link
                href="/my-apps"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              >
                Manage <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {myApps.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                >
                  <AppMonogram name={a.name} seed={a.packageName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.name}</p>
                    <p className="flex min-w-0 items-center gap-1 font-mono text-xs text-muted-foreground">
                      <span className="truncate">{a.packageName}</span>
                      <CopyButton
                        value={a.packageName}
                        label="Copy package name"
                      />
                    </p>
                  </div>
                  <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
                    <AppStatusBadge status={a.status} found={found} />
                    {a.status === "in_matchmaking" && (
                      <MatchProgress found={found} className="w-full sm:w-44" />
                    )}
                    {setups.has(a.id) && (
                      <SetupProgress
                        state={{ doneSteps: setups.get(a.id)!.doneSteps, googleGroupUrl: a.googleGroupUrl }}
                        inReview={!!setups.get(a.id)!.reviewSentAt}
                        className="w-full sm:w-60"
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="max-w-[60ch] text-xs text-muted-foreground">
          This platform can&apos;t certify Google Play opt-in status or
          guarantee production access. You remain responsible for your Play
          testing track and Google Play policies.
        </p>
      </div>

      <aside aria-labelledby="top" className="space-y-4 lg:order-none">
        <section
          aria-labelledby="community"
          className="space-y-3 rounded-2xl border bg-card p-5"
        >
          <div>
            <h2 id="community" className="font-display text-lg font-semibold">
              Community
            </h2>
            <p className="text-xs text-muted-foreground">
              Across everyone on the platform, not just you.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-2 tabular">
            {activity.map(([label, n], i) => (
              <div
                key={label}
                className="space-y-1 rounded-xl bg-muted/50 p-2.5"
              >
                <dd className="font-display text-xl font-semibold">{n}</dd>
                <dt className="flex items-center gap-1.5 text-[0.7rem] leading-tight text-muted-foreground">
                  {label}
                </dt>
              </div>
            ))}
          </dl>
        </section>
        <div className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-warning-soft text-warning-foreground">
              <Trophy className="size-4.5" aria-hidden />
            </span>
            <h2 id="top" className="font-display text-lg font-semibold">
              Top users
            </h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Rankings are coming. They&apos;ll reward completed cycles and useful
            feedback.
          </p>
          <ol className="space-y-2" aria-hidden>
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="w-4 text-xs font-semibold text-muted-foreground">
                  {i + 1}
                </span>
                <span className="size-6 rounded-full bg-muted" />
                <span
                  className="h-2 flex-1 rounded-full bg-muted"
                  style={{ maxWidth: `${80 - i * 18}%` }}
                />
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}

const ACTIVITY_DOT = ["bg-primary", "bg-warning", "bg-success"];
