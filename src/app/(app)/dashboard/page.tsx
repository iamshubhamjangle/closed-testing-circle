import { count, desc, eq } from "drizzle-orm";
import { ArrowRight, Plus, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AppMonogram } from "@/components/app-monogram";
import { AppStatusBadge, MatchProgress } from "@/components/app-status-badge";
import { CopyButton } from "@/components/copy-button";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { app, user } from "@/db/schema";
import { countPeersFound } from "@/lib/matchmaking";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const me = await requireUser();

  const [myApps, [members], [testing], found] = await Promise.all([
    db.select().from(app).where(eq(app.ownerId, me.id)).orderBy(desc(app.createdAt)).limit(4),
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(app).where(eq(app.status, "testing")),
    countPeersFound(me.id),
  ]);

  // Cohorts arrive with matchmaking; until then there are none.
  const activity = [
    ["members", members.n],
    ["active cohorts", 0],
    ["apps being tested", testing.n],
  ] as const;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_19rem] lg:gap-8">
      <div className="min-w-0 space-y-6">
        <header className="space-y-3">
          <h1 className="font-display text-3xl font-bold md:text-[2.75rem] md:leading-[1.05]">
            Welcome, {me.name.split(" ")[0]}
          </h1>
          <ul className="flex flex-wrap gap-2 text-sm tabular" aria-label="Community activity">
            {activity.map(([label, n], i) => (
              <li key={label} className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1">
                <span className={`size-2 rounded-full ${ACTIVITY_DOT[i]}`} aria-hidden />
                <span className="font-semibold">{n}</span>
                <span className="text-muted-foreground">{label}</span>
              </li>
            ))}
          </ul>
        </header>

        <section
          aria-labelledby="next"
          className="relative overflow-hidden rounded-2xl bg-panel p-5 text-panel-foreground sm:p-7"
        >
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-35" aria-hidden />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <h2 id="next" className="font-display text-2xl font-bold text-panel-foreground">
                {myApps.length === 0 ? "Register your first app" : "Your cohort is forming"}
              </h2>
              <p className="max-w-[52ch] text-sm text-panel-foreground/80 sm:text-[0.95rem]">
                {myApps.length === 0
                  ? "Add your app with its Google Play testing links. You can add several, but only one is in a cohort at a time."
                  : "We're finding members for your cohort of 16. Progress for each app is shown below and in My Apps."}
              </p>
            </div>
            <Link
              href="/my-apps"
              className={buttonVariants({ variant: "panel", size: "lg", className: "w-full sm:w-fit" })}
            >
              {myApps.length === 0 ? (
                <>
                  <Plus aria-hidden /> Register an app
                </>
              ) : (
                <>
                  Open My Apps <ArrowRight aria-hidden />
                </>
              )}
            </Link>
          </div>
        </section>

        {myApps.length > 0 && (
          <section aria-labelledby="apps" className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 id="apps" className="font-display text-xl font-semibold">Your apps</h2>
              <Link href="/my-apps" className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                Manage <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {myApps.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <AppMonogram name={a.name} seed={a.packageName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{a.name}</p>
                    <p className="flex min-w-0 items-center gap-1 font-mono text-xs text-muted-foreground">
                      <span className="truncate">{a.packageName}</span>
                      <CopyButton value={a.packageName} label="Copy package name" />
                    </p>
                  </div>
                  <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
                    <AppStatusBadge status={a.status} found={found} />
                    {a.status === "in_matchmaking" && <MatchProgress found={found} className="w-full sm:w-44" />}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="max-w-[60ch] text-xs text-muted-foreground">
          This platform can&apos;t certify Google Play opt-in status or guarantee production access. You remain
          responsible for your Play testing track and Google Play policies.
        </p>
      </div>

      <aside aria-labelledby="top" className="lg:order-none">
        <div className="space-y-3 rounded-2xl border bg-card p-5 lg:sticky lg:top-24">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-warning-soft text-warning-foreground">
              <Trophy className="size-4.5" aria-hidden />
            </span>
            <h2 id="top" className="font-display text-lg font-semibold">Top users</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Rankings are coming. They&apos;ll reward completed cycles and useful feedback.
          </p>
          <ol className="space-y-2" aria-hidden>
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="w-4 text-xs font-semibold text-muted-foreground">{i + 1}</span>
                <span className="size-6 rounded-full bg-muted" />
                <span className="h-2 flex-1 rounded-full bg-muted" style={{ maxWidth: `${80 - i * 18}%` }} />
              </li>
            ))}
          </ol>
        </div>
      </aside>
    </div>
  );
}

const ACTIVITY_DOT = ["bg-primary", "bg-warning", "bg-success"];
