"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Info, LifeBuoy, Smartphone, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { fetchJSON, postJSON } from "@/lib/fetch-json";
import { APPS_KEY, COHORT_KEY, REPLACEMENTS_KEY } from "@/lib/query-keys";
import type { OpenSpot, ReplacementEligibility } from "@/lib/replacements";
import { cn } from "@/lib/utils";

type Data = { spots: OpenSpot[]; eligibility: ReplacementEligibility };

/**
 * Running cohorts that lost testers, with a "Join as replacement" action.
 * Used on the Replacements page and, as "Apps missing testers", on Home.
 */
export function OpenSpots({ variant = "page" }: { variant?: "page" | "home" }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: REPLACEMENTS_KEY,
    queryFn: () => fetchJSON<Data>("/api/cohort/replacements"),
    refetchInterval: 60_000,
  });
  const home = variant === "home";

  if (isPending) {
    return (
      <div className="grid gap-3 md:grid-cols-2" aria-busy>
        {[0, 1].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-center text-sm">
        <p className="text-muted-foreground">Couldn&apos;t load open spots.</p>
        <Button variant="outline" className="mt-3" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { spots, eligibility } = data;
  if (spots.length === 0) {
    return home ? (
      <p className="rounded-2xl border border-dashed bg-card/60 p-4 text-sm text-muted-foreground">
        No cohort is missing testers right now. When one loses a tester, it shows up here.
      </p>
    ) : (
      <div className="rounded-2xl border-2 border-dashed bg-card/60 p-8 text-center sm:p-12">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <LifeBuoy className="size-7" aria-hidden />
        </span>
        <p className="font-display text-xl font-semibold">No open spots right now</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Every running cohort has all 16 testers. When a tester leaves or goes inactive, their cohort lists the open
          spot here. Check back later, or start your own cycle from My Apps.
        </p>
        <Link href="/my-apps" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Go to My Apps <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!eligibility.canJoin && (
        <p className="flex items-start gap-2 rounded-xl border bg-muted/50 p-3 text-sm text-muted-foreground" role="status">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {eligibility.reason}
        </p>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {spots.map((s) => (
          <li key={s.cohortId}>
            <SpotCard spot={s} canJoin={eligibility.canJoin} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SpotCard({ spot: s, canJoin }: { spot: OpenSpot; canJoin: boolean }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const join = useMutation({
    mutationFn: () => postJSON("/api/cohort/replacements", { cohortId: s.cohortId }),
    onSuccess: () => {
      toast.success("You joined the cohort. Install every app to get started.");
      qc.invalidateQueries({ queryKey: COHORT_KEY });
      qc.invalidateQueries({ queryKey: APPS_KEY });
      qc.invalidateQueries({ queryKey: REPLACEMENTS_KEY });
      router.push("/testing");
      router.refresh();
    },
    onError: (e) => {
      toast.error(e.message);
      setConfirming(false);
      qc.invalidateQueries({ queryKey: REPLACEMENTS_KEY });
    },
  });

  const stats = [
    { icon: Smartphone, label: "Apps to test", value: String(s.apps) },
    { icon: Users, label: "Active testers", value: `${s.activeMembers}/16` },
    { icon: CalendarDays, label: "Your days", value: `${s.daysToHelp}` },
  ];

  return (
    <article className="flex h-full flex-col rounded-2xl border bg-card">
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {s.phase === "prep" ? "Prep · starts soon" : `Day ${s.day} of ${s.totalDays}`}
            </p>
            <h3 className="font-display text-lg font-semibold leading-tight">
              {s.openSpots} open spot{s.openSpots === 1 ? "" : "s"}
            </h3>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-semibold",
              s.activeMembers <= 14 ? "bg-warning-soft text-warning-foreground" : "bg-accent text-accent-foreground",
            )}
          >
            {s.activeMembers <= 14 ? "Needs help" : "1 tester short"}
          </span>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl bg-muted/50 px-2.5 py-2">
              <dt className="flex items-center gap-1 text-[0.7rem] text-muted-foreground">
                <Icon className="size-3" aria-hidden /> {label}
              </dt>
              <dd className="font-display text-lg font-semibold tabular leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-muted-foreground">
          {s.phase === "prep"
            ? `You'd test from Day 1 to Day ${s.totalDays}.`
            : `You'd start on Day ${s.startsOnDay}, with your own opt-in period, and check in through Day ${s.totalDays}.`}{" "}
          You test their apps; you don&apos;t add one.
        </p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-2.5">
        {confirming ? (
          <>
            <p className="text-xs text-muted-foreground">Install {s.apps} apps and check in daily?</p>
            <div className="ml-auto flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={join.isPending}>
                Cancel
              </Button>
              <Button size="sm" onClick={() => join.mutate()} disabled={join.isPending}>
                Confirm and join
              </Button>
            </div>
          </>
        ) : (
          <Button variant="outline" size="sm" className="ml-auto" disabled={!canJoin} onClick={() => setConfirming(true)}>
            <UserPlus data-icon="inline-start" /> Join as replacement
          </Button>
        )}
      </div>
    </article>
  );
}
