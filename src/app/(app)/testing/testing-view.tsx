"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  LifeBuoy,
  MessagesSquare,
  PartyPopper,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { AppMonogram } from "@/components/app-monogram";
import { Countdown } from "@/components/countdown";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MIN_FEEDBACK_CHARS, MISSED_DAYS_LIMIT } from "@/lib/cohort-phase";
import type { CohortAppDTO, CohortView, ReportAppDTO } from "@/lib/cohorts";
import { fetchJSON, postJSON, type ApiError } from "@/lib/fetch-json";
import { playStoreUrl } from "@/lib/play-links";
import { APPS_KEY, COHORT_KEY } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { ThreadsDialog } from "./threads-dialog";

type Data = { cohort: CohortView | null; reports?: ReportAppDTO[]; matching?: boolean };

export function TestingView() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: COHORT_KEY,
    queryFn: () => fetchJSON<Data>("/api/cohort"),
    refetchInterval: 30_000,
  });
  const [threadsFor, setThreadsFor] = useState<string | null>(null);
  const refresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: COHORT_KEY });
    qc.invalidateQueries({ queryKey: APPS_KEY });
  }, [qc]);

  if (isPending) {
    return (
      <>
        <PageHeader title="Testing" />
        <div className="space-y-3" aria-busy>
          <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          <div className="grid gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        </div>
      </>
    );
  }
  if (isError) {
    return (
      <>
        <PageHeader title="Testing" />
        <div className="rounded-2xl border bg-card p-6 text-center text-sm">
          <p className="text-muted-foreground">Couldn&apos;t load your cohort.</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      </>
    );
  }
  if (!data.cohort) return <NoCohort reports={data.reports ?? []} matching={!!data.matching} />;

  const v = data.cohort;
  const others = v.apps.filter((a) => !a.isMine && !a.dropped);
  const dropped = v.apps.filter((a) => a.dropped);
  const mine = v.apps.find((a) => a.isMine) ?? null;
  const open = v.apps.find((a) => a.id === threadsFor) ?? null;
  const finished = v.cohort.phase === "completed";
  // Prep for everyone; a replacement who joins mid-cycle installs everything first, then checks in.
  const installing = v.cohort.phase === "prep" || (v.cohort.phase === "testing" && v.me.isReplacement && !v.me.prepDoneAt);

  return (
    <>
      <PageHeader
        title="Testing"
        description={
          v.cohort.phase === "prep"
            ? "Install every app in your cohort before Day 1. Tick each one as you go."
            : installing
              ? "You joined as a replacement. Install every app, confirm, then check in daily."
            : finished
              ? "Your cohort's 15 days are done. Threads stay readable."
              : "Open each app, use it for a few minutes, then mark it tested today."
        }
      />
      <div className="space-y-6">
        <PhaseStepper view={v} />
        <PhaseBanner view={v} onElapsed={refresh} />

        {v.me.status !== "active" && !finished && (
          <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3 text-sm text-warning-foreground" role="status">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {v.me.status === "inactive"
              ? `You've missed ${v.me.missedDays} check-in days, so you're marked inactive. Keep checking in: your app stays in the cohort.`
              : "You've left this cohort. Your app stays in it until the cycle ends."}
          </p>
        )}

        {v.me.isReplacement && !finished && (
          <p className="flex items-start gap-2 rounded-xl border bg-accent/60 p-3 text-sm text-accent-foreground" role="status">
            <Users className="mt-0.5 size-4 shrink-0" aria-hidden />
            {v.me.firstDay <= 1
              ? "You're a replacement tester in this cohort. You test every app; you don't have an app of your own here."
              : `You're a replacement tester with your own opt-in period, counted from Day ${v.me.firstDay}. You test every app; you don't have an app of your own here.`}
          </p>
        )}

        {v.cohort.phase !== "prep" && <DayStrip view={v} />}

        <section aria-labelledby="cohort-apps" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="cohort-apps" className="font-display text-xl font-semibold">
              {installing ? "Install these apps" : finished ? "Cohort apps" : "Today's check-in"}
            </h2>
            <p className="text-sm text-muted-foreground tabular">
              {installing
                ? `${v.progress.installed} of ${v.progress.installTarget} installed`
                : finished
                  ? `${others.length} apps`
                  : `${v.progress.today} of ${v.progress.todayTarget} tested`}
            </p>
          </div>
          <ul className="grid gap-3 md:grid-cols-2">
            {others.map((a) => (
              <li key={a.id}>
                <CohortAppCard app={a} view={v} installing={installing} onThreads={() => setThreadsFor(a.id)} />
              </li>
            ))}
          </ul>
          {installing && <PrepDone view={v} />}
        </section>

        {dropped.length > 0 && (
          <section aria-labelledby="dropped-apps" className="space-y-2">
            <h2 id="dropped-apps" className="text-sm font-semibold">Dropped from this cohort</h2>
            <p className="text-xs text-muted-foreground">
              These developers left mid-cycle, so their apps no longer need installs or check-ins. Threads stay
              readable.
            </p>
            <ul className="flex flex-wrap gap-2">
              {dropped.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => setThreadsFor(a.id)}
                    className="inline-flex items-center gap-2 rounded-full border border-dashed bg-muted/40 px-3 py-1 text-sm text-muted-foreground hover:bg-muted"
                  >
                    <span className="line-through">{a.name}</span>
                    <Badge variant="outline" className="h-5 px-1.5 text-[0.65rem]">Dropped</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {mine && v.myApp && <MyAppSection app={mine} view={v} onThreads={() => setThreadsFor(mine.id)} />}

        {!finished && v.me.status !== "dropped" && <LeaveCohort view={v} onLeft={refresh} />}

        <p className="max-w-[60ch] text-xs text-muted-foreground">
          Check-ins here are this platform&apos;s own record. They can&apos;t confirm Google Play opt-in status or
          guarantee production access.
        </p>
      </div>

      <ThreadsDialog app={open} readOnly={finished || v.me.status === "dropped" || !!open?.dropped} onOpenChange={(o) => !o && setThreadsFor(null)} />
    </>
  );
}

function NoCohort({ reports, matching }: { reports: ReportAppDTO[]; matching: boolean }) {
  const steps = matching
    ? [
        { icon: Users, title: "Your app is matching", body: "When 16 members are matched, your cohort starts here: 24 hours to install everyone's app, then 15 days of daily check-ins.", href: "/my-apps", cta: "See matchmaking in My Apps" },
      ]
    : [
        { icon: Plus, title: "Start a new cycle", body: "Add an app in My Apps. When 16 members are matched, your cohort starts here.", href: "/my-apps", cta: "Go to My Apps" },
        { icon: LifeBuoy, title: "Help a cohort finish", body: "Cohorts that lost a tester list open spots. Join one as a replacement tester.", href: "/replacements", cta: "See open spots" },
      ];

  return (
    <>
      <PageHeader title="Testing" description="Your running cohort shows up here. Finished cycles move to their testing reports." />
      <div className="space-y-6">
        <section aria-labelledby="no-cohort" className="rounded-2xl border bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
              <FlaskConical className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-4">
              <div className="space-y-1">
                <h2 id="no-cohort" className="font-display text-xl font-semibold">
                  {matching ? "Your next cohort is on its way" : "You're not in a cohort right now"}
                </h2>
                <p className="max-w-[60ch] text-sm text-muted-foreground">
                  {reports.length > 0
                    ? "Your last cycle is complete. Here's what you can do next."
                    : "Testing happens in cohorts of 16 members who test each other's apps."}
                </p>
              </div>
              <ul className={cn("grid gap-3", steps.length > 1 && "sm:grid-cols-2")}>
                {steps.map(({ icon: Icon, title, body, href, cta }) => (
                  <li key={title} className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-4">
                    <p className="inline-flex items-center gap-2 font-semibold">
                      <Icon className="size-4 text-primary" aria-hidden /> {title}
                    </p>
                    <p className="text-sm text-muted-foreground">{body}</p>
                    <Link href={href} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-auto w-fit" })}>
                      {cta}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {reports.length > 0 && (
          <section aria-labelledby="reports" className="space-y-3">
            <div className="space-y-0.5">
              <h2 id="reports" className="font-display text-xl font-semibold">Testing reports</h2>
              <p className="text-sm text-muted-foreground">
                A record of each cycle: testers, installs, daily check-ins and feedback. Download it as a PDF to share,
                for example with Google Play support. Reports are also in My Apps.
              </p>
            </div>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {reports.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                  <AppMonogram name={r.name} seed={r.packageName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{r.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.completedAt ? `Completed ${new Date(r.completedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : "In progress"}
                    </p>
                  </div>
                  <Link href={`/reports/${r.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <FileText data-icon="inline-start" /> View report
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function PhaseBanner({ view: v, onElapsed }: { view: CohortView; onElapsed: () => void }) {
  const { phase, day, totalDays, nextAt } = v.cohort;
  const pct =
    phase === "prep"
      ? v.progress.installed / Math.max(1, v.progress.installTarget)
      : phase === "testing"
        ? v.progress.today / Math.max(1, v.progress.todayTarget)
        : 1;

  return (
    <section aria-labelledby="phase" className="relative overflow-hidden rounded-2xl bg-panel p-5 text-panel-foreground sm:p-7">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-panel-foreground/70">
              {phase === "prep" ? "Phase 2 · Prep" : phase === "testing" ? "Phase 3 · Testing" : "Completed"}
            </p>
            {nextAt && (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-white">
                {phase === "prep" ? "Day 1 starts in " : `Day ${day} ends in `}
                <Countdown to={nextAt} serverNow={v.serverNow} onDone={onElapsed} className="tabular" />
              </span>
            )}
          </div>
          <h2 id="phase" className="font-display text-3xl font-bold text-panel-foreground">
            {phase === "prep" ? "Install everyone's app" : phase === "testing" ? `Day ${day} of ${totalDays}` : "Cycle complete"}
          </h2>
          {phase === "testing" && day === totalDays && (
            <p className="text-sm font-semibold text-panel-foreground">Last day: feedback is required for every app.</p>
          )}
          {!nextAt && <p className="text-sm text-panel-foreground/80">Thanks for testing. Your app&apos;s feedback is below.</p>}
          <p className="inline-flex items-center gap-1.5 text-xs text-panel-foreground/70">
            <Users className="size-3.5" aria-hidden />
            {v.cohort.activeMembers} of {v.cohort.memberCount} members active
            {v.cohort.replacementSearch && " · looking for replacements"}
          </p>
        </div>
        {phase !== "completed" && (
          <div className="w-full space-y-1.5 sm:w-56">
            <div
              className="h-2 overflow-hidden rounded-full bg-panel-foreground/15"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct * 100)}
              aria-label={phase === "prep" ? "Apps installed" : "Apps tested today"}
            >
              <div className="h-full rounded-full bg-signal transition-[width] duration-500" style={{ width: `${pct * 100}%` }} />
            </div>
            <p className="text-xs text-panel-foreground/80 tabular">
              {phase === "prep"
                ? `${v.progress.installed}/${v.progress.installTarget} installed${v.me.prepDoneAt ? " · confirmed" : ""}`
                : `${v.progress.today}/${v.progress.todayTarget} tested today`}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function PhaseStepper({ view: v }: { view: CohortView }) {
  const { phase, day, totalDays } = v.cohort;
  const current = phase === "prep" ? 1 : phase === "testing" ? 2 : 4;
  const steps = [
    { label: "Matching", sub: "16 of 16 found" },
    { label: "Prep", sub: "Install apps · 24h" },
    { label: "Testing", sub: phase === "testing" ? `Day ${day}/${totalDays}` : `${totalDays} days` },
    { label: "Cohort completed", sub: phase === "completed" ? "Done" : `After Day ${totalDays}` },
  ];
  return (
    <nav aria-label="Cohort phases">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        {steps.map((s, i) => {
          const done = i < current || phase === "completed";
          const active = i === current && phase !== "completed";
          return (
            <li key={s.label} className="flex items-center gap-2">
              {i > 0 && <span className={cn("h-px w-5 sm:w-8", done || active ? "bg-primary" : "bg-border")} aria-hidden />}
              <span
                aria-current={active ? "step" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5",
                  active && "border-primary bg-primary text-primary-foreground",
                  done && "border-transparent bg-success-soft text-success-foreground",
                  !done && !active && "text-muted-foreground",
                )}
              >
                {done ? (
                  <Check className="size-3.5" aria-hidden />
                ) : (
                  <span className="grid size-4 place-items-center rounded-full bg-current/15 text-[0.6rem] font-bold tabular" aria-hidden>
                    {i + 1}
                  </span>
                )}
                <span className="font-semibold">{s.label}</span>
                <span className={cn("text-xs tabular", active ? "text-primary-foreground/80" : "opacity-75")}>{s.sub}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function DayStrip({ view: v }: { view: CohortView }) {
  const { day, totalDays, phase } = v.cohort;
  return (
    <section aria-labelledby="days" className="space-y-2">
      <div className="flex items-baseline justify-between">
        <h2 id="days" className="text-sm font-semibold">Your check-ins</h2>
        {v.me.missedDays > 0 && (
          <p className="text-xs text-muted-foreground">
            {v.me.missedDays} missed · {MISSED_DAYS_LIMIT} missed days marks you inactive
          </p>
        )}
      </div>
      <ol className="grid grid-cols-5 gap-1.5 sm:grid-cols-15">
        {Array.from({ length: totalDays }, (_, i) => {
          const d = i + 1;
          const h = v.history.find((x) => x.day === d);
          const today = phase === "testing" && d === day;
          const full = !!h && h.done >= h.target;
          const missed = !!h && !today && !full;
          return (
            <li
              key={d}
              title={h ? `Day ${d}: ${h.done}/${h.target} tested` : `Day ${d}`}
              className={cn(
                "flex h-11 flex-col items-center justify-center rounded-lg border text-xs tabular",
                full && "border-transparent bg-success-soft text-success-foreground",
                missed && "border-transparent bg-warning-soft text-warning-foreground",
                today && !full && "border-primary bg-card font-semibold text-foreground ring-2 ring-primary/30",
                !h && "bg-muted/40 text-muted-foreground",
              )}
            >
              <span className="font-semibold">{d}</span>
              <span className="text-[0.65rem] leading-none">
                {full ? <Check className="size-3" aria-label="done" /> : h ? `${h.done}/${h.target}` : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function CohortAppCard({
  app: a,
  view: v,
  installing,
  onThreads,
}: {
  app: CohortAppDTO;
  view: CohortView;
  installing: boolean;
  onThreads: () => void;
}) {
  const qc = useQueryClient();
  // While installing (prep, or a replacement catching up) the card shows install steps, not check-ins.
  // After leaving, cards are read-only (threads become read-only).
  const phase = v.me.status === "dropped" ? "completed" : installing ? "prep" : v.cohort.phase;
  const lastDay = phase === "testing" && v.cohort.day === v.cohort.totalDays;
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState(a.todayFeedback ?? "");
  const [error, setError] = useState<string | null>(null);

  const install = useMutation({
    mutationFn: (installed: boolean) => postJSON("/api/cohort/installs", { appId: a.id, installed }),
    onMutate: async (installed) => {
      await qc.cancelQueries({ queryKey: COHORT_KEY });
      qc.setQueryData<Data>(COHORT_KEY, (d) =>
        d?.cohort
          ? {
              cohort: {
                ...d.cohort,
                me: installed ? d.cohort.me : { ...d.cohort.me, prepDoneAt: null },
                apps: d.cohort.apps.map((x) => (x.id === a.id ? { ...x, installed } : x)),
                progress: { ...d.cohort.progress, installed: d.cohort.progress.installed + (installed ? 1 : -1) },
              },
            }
          : d,
      );
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => qc.invalidateQueries({ queryKey: COHORT_KEY }),
  });

  const check = useMutation({
    mutationFn: (fb: string) => postJSON("/api/cohort/check-ins", { appId: a.id, feedback: fb }),
    onSuccess: () => {
      setFeedbackOpen(false);
      setError(null);
      qc.invalidateQueries({ queryKey: COHORT_KEY });
    },
    onError: (e: ApiError) => {
      if (e.fields?.feedback) setError(e.fields.feedback);
      else toast.error(e.message);
    },
  });

  const submit = () => {
    if (lastDay && feedback.trim().length < MIN_FEEDBACK_CHARS) {
      setError(`Feedback is required on the last day (at least ${MIN_FEEDBACK_CHARS} characters)`);
      return;
    }
    check.mutate(feedback);
  };

  const showForm = phase === "testing" && (feedbackOpen || (lastDay && !a.checkedInToday));
  const installHref = a.installUrl ?? playStoreUrl(a.packageName);

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl border bg-card",
        phase === "testing" && a.checkedInToday && "border-success/40",
        phase === "prep" && a.installed && "border-success/40",
      )}
    >
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <AppMonogram name={a.name} seed={a.packageName} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-lg font-semibold leading-tight">{a.name}</h3>
            <p className="truncate text-xs text-muted-foreground">
              by {a.ownerName} · Android {a.minAndroidVersion}+
              {a.ownerStatus !== "active" && ` · developer ${a.ownerStatus}`}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onThreads} aria-label={`Threads for ${a.name}`}>
            <MessagesSquare data-icon="inline-start" />
            {a.threadCount}
            {a.unreadCount > 0 && (
              <span className="rounded-full bg-signal px-1.5 text-[0.65rem] font-semibold text-signal-foreground">
                {a.unreadCount} new
              </span>
            )}
          </Button>
        </div>

        <details className="group text-sm">
          <summary className="cursor-pointer text-xs font-semibold text-primary">What to test</summary>
          <p className="mt-1.5 whitespace-pre-wrap text-muted-foreground">{a.testingInstructions}</p>
        </details>

        {phase === "prep" && (
          <div className="flex flex-wrap gap-2">
            {a.googleGroupUrl && <LinkButton href={a.googleGroupUrl} step={0} label="Join group" />}
            <LinkButton href={a.optInUrl} step={1} label="Opt in" />
            <LinkButton href={installHref} step={2} label="Install" icon={Download} />
            <span className="inline-flex items-center gap-1.5 px-1 text-sm text-muted-foreground">
              <span className="grid size-4 place-items-center rounded-full bg-muted text-[0.6rem] font-bold tabular" aria-hidden>
                3
              </span>
              Mark installed below
            </span>
          </div>
        )}

        {showForm && (
          <div className="space-y-2">
            <Textarea
              value={feedback}
              onChange={(e) => {
                setFeedback(e.target.value);
                setError(null);
              }}
              placeholder={lastDay ? "Final feedback for the developer (required)" : "Feedback for the developer (optional)"}
              aria-label={`Feedback for ${a.name}`}
              aria-invalid={!!error}
              maxLength={2000}
              className="min-h-20"
            />
            {error && (
              <p className="text-xs font-medium text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
        )}
        {phase !== "prep" && a.checkedInToday && a.todayFeedback && !showForm && (
          <p className="rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Your feedback today: </span>
            {a.todayFeedback}
          </p>
        )}
      </div>

      {phase === "prep" && (
        <label className="mt-auto flex cursor-pointer items-center gap-3 border-t bg-muted/40 px-4 py-3 text-sm font-medium">
          <input
            type="checkbox"
            className="size-4.5 accent-primary"
            checked={a.installed}
            disabled={install.isPending}
            onChange={(e) => install.mutate(e.target.checked)}
          />
          {a.installed ? "Installed" : "Mark as installed"}
          {a.installed && <CheckCircle2 className="ml-auto size-4 text-success" aria-hidden />}
        </label>
      )}

      {phase === "testing" && (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-2.5">
          {a.checkedInToday && !showForm ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success-foreground">
                <CheckCircle2 className="size-4 text-success" aria-hidden /> Testing completed today
              </span>
              <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setFeedbackOpen(true)}>
                {a.todayFeedback ? "Edit feedback" : "Add feedback"}
              </Button>
            </>
          ) : showForm ? (
            <>
              {!lastDay && (
                <Button variant="ghost" size="sm" onClick={() => setFeedbackOpen(false)}>
                  Cancel
                </Button>
              )}
              <Button variant="outline" size="sm" className="ml-auto" onClick={submit} disabled={check.isPending}>
                {a.checkedInToday ? "Save feedback" : "Submit feedback and complete testing"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" size="sm" className="ml-auto" onClick={() => setFeedbackOpen(true)}>
                Add feedback
              </Button>
              <Button variant="outline" size="sm" onClick={submit} disabled={check.isPending}>
                Complete testing
              </Button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

function LinkButton({
  href,
  label,
  step,
  icon: Icon = ExternalLink,
}: {
  href: string;
  label: string;
  step: number;
  icon?: typeof ExternalLink;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      <span className="grid size-4 place-items-center rounded-full bg-muted text-[0.6rem] font-bold tabular" aria-hidden>
        {step > 0 ? step : "•"}
      </span>
      {label}
      <Icon className="size-3" aria-hidden />
    </a>
  );
}

function PrepDone({ view: v }: { view: CohortView }) {
  const qc = useQueryClient();
  const all = v.progress.installed >= v.progress.installTarget;
  const done = useMutation({
    mutationFn: () => postJSON("/api/cohort/prep-done", {}),
    onSuccess: () => {
      toast.success("Nice. You're ready for Day 1.");
      qc.invalidateQueries({ queryKey: COHORT_KEY });
    },
    onError: (e) => toast.error(e.message),
  });

  if (v.me.prepDoneAt) {
    return (
      <p className="flex items-center gap-2 rounded-2xl border border-success/40 bg-success-soft p-4 text-sm font-medium text-success-foreground" role="status">
        <PartyPopper className="size-5 shrink-0" aria-hidden />
        All {v.progress.installTarget} apps installed and confirmed.{" "}
        {v.cohort.phase === "prep" ? "Check-ins open on Day 1." : "Check-ins are open."}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">
        {all
          ? "Everything's ticked. Confirm to let your cohort know you're ready."
          : `Tick each app once it's installed. ${v.progress.installTarget - v.progress.installed} to go.`}
      </p>
      <Button size="lg" variant="signal" disabled={!all || done.isPending} onClick={() => done.mutate()}>
        <Check data-icon="inline-start" /> Done, all installed
      </Button>
    </div>
  );
}

function MyAppSection({ app: a, view: v, onThreads }: { app: CohortAppDTO; view: CohortView; onThreads: () => void }) {
  const my = v.myApp!;
  return (
    <section aria-labelledby="my-app" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="my-app" className="font-display text-xl font-semibold">Your app: {a.name}</h2>
        <Button variant="outline" size="sm" onClick={onThreads}>
          <MessagesSquare data-icon="inline-start" /> Feedback &amp; threads ({a.threadCount})
          {a.unreadCount > 0 && <Badge variant="signal" className="h-5 px-1.5">{a.unreadCount} new</Badge>}
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Installed by" value={`${my.installs}/${v.progress.installTarget}`} />
        <Stat
          label="Tested today"
          value={v.cohort.phase === "testing" ? `${my.testersToday}/${v.progress.todayTarget}` : "–"}
        />
        <Stat label="Feedback notes" value={String(my.feedback.length)} />
      </dl>
      <p className="text-sm text-muted-foreground">
        Check-in feedback from your testers is posted to your app&apos;s threads, marked Feedback, so you can reply
        to it there.
      </p>
    </section>
  );
}

function LeaveCohort({ view: v, onLeft }: { view: CohortView; onLeft: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const leave = useMutation({
    mutationFn: () => postJSON("/api/cohort/leave", {}),
    onSuccess: () => {
      toast.success("You left the cohort. Your spot is open for a replacement.");
      setConfirming(false);
      onLeft();
    },
    onError: (e) => toast.error(e.message),
  });
  const replacement = !v.myApp;
  return (
    <section aria-labelledby="leave" className="rounded-2xl border border-dashed p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h2 id="leave" className="text-sm font-semibold">
            Can&apos;t keep testing?
          </h2>
          <p className="max-w-[65ch] text-xs text-muted-foreground">
            Leave instead of going quiet, so your spot opens for a replacement right away and the other apps keep
            their testers.{" "}
            {replacement
              ? "You'll be free to join another cohort or add apps."
              : "Your app will be pulled from testing and marked Dropped for the cohort. You'll be free to add apps or join another cohort."}
          </p>
        </div>
        {confirming ? (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={leave.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={() => leave.mutate()} disabled={leave.isPending}>
              Yes, leave cohort
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
            Leave cohort
          </Button>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card px-3 py-2.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-display text-xl font-semibold tabular">{value}</dd>
    </div>
  );
}
