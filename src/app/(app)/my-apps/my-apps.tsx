"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, FileText, Plus, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AppMonogram } from "@/components/app-monogram";
import { AppStatusBadge, MatchProgress } from "@/components/app-status-badge";
import { CohortOverview } from "@/components/cohort-overview";
import { CopyButton } from "@/components/copy-button";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { App } from "@/db/schema";
import type { CohortSummary } from "@/lib/cohorts";
import { APPS_KEY } from "@/lib/query-keys";
import { AppForm } from "./app-form";

export type AppDTO = Omit<App, "createdAt" | "updatedAt"> & { createdAt: string; updatedAt: string };



export function MyApps() {
  const [adding, setAdding] = useState(false);
  const { data: result, isPending, isError, refetch } = useQuery({
    refetchInterval: 15_000,
    queryKey: APPS_KEY,
    queryFn: async (): Promise<{ apps: AppDTO[]; found: number; cohort: CohortSummary | null; canAddApp: boolean }> => {
      const res = await fetch("/api/apps");
      if (!res.ok) throw new Error("Failed to load apps");
      return res.json();
    },
  });

  // New apps are blocked while the user is in a running cohort (as an owner or a replacement).
  const locked = result?.canAddApp === false;

  if (adding && !locked) {
    return (
      <>
        <PageHeader
          title="Register an app"
          description="Everything here is shown to your cohort's testers."
        />
        <AppForm onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="My Apps"
        description="Register the apps you want tested. Only one can be in a cohort at a time."
        action={
          <Button onClick={() => setAdding(true)} disabled={isPending || locked}>
            <Plus data-icon="inline-start" /> Add app
          </Button>
        }
      />
      {locked && (
        <p className="-mt-3 mb-5 text-sm text-muted-foreground md:-mt-5" role="status">
          You&apos;re in a running cohort, so you can&apos;t add apps until it finishes. This keeps a second app from
          queueing or starting testing mid-cycle.
        </p>
      )}

      {isPending ? (
        <div className="grid gap-3 md:grid-cols-2" aria-busy>
          {[0, 1].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border bg-card p-6 text-center text-sm">
          <p className="text-muted-foreground">Couldn&apos;t load your apps.</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : result.apps.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed bg-card/60 p-8 text-center sm:p-12">
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-signal text-signal-foreground">
            <Smartphone className="size-7" aria-hidden />
          </span>
          <p className="font-display text-xl font-semibold">No apps yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Add your first app to get ready for a testing cohort.
          </p>
          <Button className="mt-5" onClick={() => setAdding(true)} disabled={locked}>
            <Plus data-icon="inline-start" /> Add your first app
          </Button>
        </div>
      ) : (
        <>
        {result.cohort && result.cohort.phase !== "completed" && (
          <CohortOverview summary={result.cohort} className="mb-4" />
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {result.apps.map((a) => (
            <li key={a.id}>
              <Card className="h-full gap-0 rounded-2xl py-0">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <AppMonogram name={a.name} seed={a.packageName} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-lg font-semibold leading-tight">{a.name}</h2>
                      <p className="flex min-w-0 items-center gap-1 font-mono text-xs text-muted-foreground">
                        <span className="truncate">{a.packageName}</span>
                        <CopyButton value={a.packageName} label="Copy package name" />
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AppStatusBadge status={a.status} found={result.found} />
                    <Badge variant="outline" className="text-muted-foreground">Android {a.minAndroidVersion}+</Badge>
                  </div>
                  {a.status === "in_matchmaking" && <MatchProgress found={result.found} />}
                  <p className="line-clamp-2 text-sm text-muted-foreground">{a.description}</p>
                </CardContent>
                <div className="mt-auto flex flex-wrap items-center gap-x-1 gap-y-1 border-t bg-muted/40 px-3 py-2 text-xs">
                  <LinkChip label="Opt-in link" href={a.optInUrl} />
                  {a.installUrl && <LinkChip label="Play listing" href={a.installUrl} />}
                  {a.googleGroupUrl && <LinkChip label="Google Group" href={a.googleGroupUrl} />}
                  {(a.status === "completed" || a.status === "testing" || a.status === "dropped") && (
                    <Link
                      href={`/reports/${a.id}`}
                      className={buttonVariants({ variant: a.status === "completed" ? "outline" : "ghost", size: "sm", className: "ml-auto" })}
                    >
                      <FileText data-icon="inline-start" /> View report
                    </Link>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
        </>
      )}
    </>
  );
}

/** A Play link with one-click copy (to share with testers) and open. */
function LinkChip({ label, href }: { label: string; href: string }) {
  return (
    <span className="inline-flex items-center rounded-lg pl-2 font-medium text-foreground/80">
      <a href={href} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 hover:text-primary">
        {label} <ExternalLink className="size-3" aria-hidden />
      </a>
      <CopyButton value={href} label={`Copy ${label.toLowerCase()}`} />
    </span>
  );
}
