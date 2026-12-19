import { count, desc, eq } from "drizzle-orm";
import { ArrowRight, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/db";
import { app, user } from "@/db/schema";
import { requireOnboardedUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const me = await requireOnboardedUser();

  const [myApps, [members], [testing]] = await Promise.all([
    db.select().from(app).where(eq(app.ownerId, me.id)).orderBy(desc(app.createdAt)).limit(4),
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(app).where(eq(app.status, "testing")),
  ]);

  // Cohorts arrive with matchmaking; until then there are none.
  const activity = [
    ["members", members.n],
    ["active cohorts", 0],
    ["apps being tested", testing.n],
  ] as const;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-12">
      <div className="space-y-10">
        <header className="space-y-1">
          <h1 className="font-display text-3xl font-medium tracking-tight md:text-4xl">
            Welcome, @{me.username}
          </h1>
          <p className="text-sm text-muted-foreground tabular">
            {activity.map(([label, n], i) => (
              <span key={label}>
                {i > 0 && " · "}
                {n} {label}
              </span>
            ))}
          </p>
        </header>

        <section aria-labelledby="next" className="space-y-3 border-y py-6">
          <h2 id="next" className="font-medium">Next step</h2>
          {myApps.length === 0 ? (
            <>
              <p className="max-w-[55ch] text-muted-foreground">
                Register your app with its Google Play testing links. You can add several, but only one is in a cohort at a time.
              </p>
              <Link href="/my-apps" className={buttonVariants({ size: "lg" })}>
                Register an app
              </Link>
            </>
          ) : (
            <p className="max-w-[55ch] text-muted-foreground">
              Your app{myApps.length > 1 ? "s are" : " is"} registered. Matchmaking opens soon; you&apos;ll
              be placed in a cohort of 16 and notified here.
            </p>
          )}
        </section>

        {myApps.length > 0 && (
          <section aria-labelledby="apps" className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 id="apps" className="font-medium">Your apps</h2>
              <Link href="/my-apps" className="inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline">
                Manage <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </div>
            <ul className="divide-y border-y">
              {myApps.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{a.packageName}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {a.status === "ready" ? "Ready" : a.status.replace("_", " ")}
                  </span>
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

      <aside aria-labelledby="top" className="order-first lg:order-none">
        <div className="rounded-xl border bg-card p-5 lg:sticky lg:top-20">
          <div className="flex items-center gap-2">
            <Trophy className="size-4 text-signal-ink" aria-hidden />
            <h2 id="top" className="font-medium">Top users</h2>
          </div>
          <p className="mt-3 font-display text-xl text-muted-foreground">Coming soon…</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Rankings will reward completed cycles and useful feedback.
          </p>
        </div>
      </aside>
    </div>
  );
}
