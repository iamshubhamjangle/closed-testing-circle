"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CheckCheck, Clock, ExternalLink, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { CopyButton } from "@/components/copy-button";
import { Field } from "@/components/field";
import { PageHeader } from "@/components/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppSetupDTO } from "@/lib/app-setup";
import { type ApiError, fetchJSON, postJSON } from "@/lib/fetch-json";
import { parseGoogleGroup } from "@/lib/play-links";
import {
  APP_CONTENT_STEPS,
  CLOSED_TEST_STEPS,
  CONSOLE_STEPS,
  GO_LIVE_STEPS,
  STORE_STEPS,
  currentStage,
  isSetupComplete,
  isStepDone,
  stageProgress,
  type SetupStageId,
  type SetupState,
  type SetupStep,
  type SetupStepId,
} from "@/lib/play-setup";
import { APPS_KEY } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import type { SetupPatch } from "@/lib/validators";
import { AppForm } from "../../app-form";
import { SetupStepper } from "../../setup-stepper";
import { type AppDTO, type MyAppsData, useMyApps } from "../../use-my-apps";

const PLAY_CONSOLE = "https://play.google.com/console";

export function AppSetup({ appId }: { appId: string }) {
  const { data, isPending, isError, refetch } = useMyApps();

  if (isPending) {
    return (
      <div className="max-w-4xl space-y-6" aria-busy>
        <div className="h-12 w-2/3 animate-pulse rounded-xl bg-muted" />
        <div className="h-16 animate-pulse rounded-xl bg-muted" />
        <div className="h-96 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }
  if (isError) {
    return (
      <Notice text="Couldn't load your app.">
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </Notice>
    );
  }

  const app = data.apps.find((a) => a.id === appId);
  if (!app?.setup) {
    return (
      <Notice text={app ? `${app.name} has finished setup.` : "This app isn't in your list."}>
        <Link href="/my-apps" className={cn(buttonVariants({ variant: "outline" }))}>
          Go to My Apps
        </Link>
      </Notice>
    );
  }
  return <Setup key={app.id} app={app} setup={app.setup} inCohort={!data.canAddApp} />;
}

function Notice({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-8 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

function Setup({ app, setup, inCohort }: { app: AppDTO; setup: AppSetupDTO; inCohort: boolean }) {
  const state: SetupState = { doneSteps: setup.doneSteps, googleGroupUrl: app.googleGroupUrl };
  // Opens on the first unfinished stage, then moves only when the developer does.
  const [stage, setStage] = useState<SetupStageId>(() => currentStage(state));
  const top = useRef<HTMLDivElement>(null);
  const save = useSaveSetup(app.id);

  const go = (next: SetupStageId) => {
    setStage(next);
    top.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  const tick = (steps: SetupStepId[], done: boolean) => save.mutate({ steps, done });

  const detail = (id: SetupStageId) => {
    const p = stageProgress(state, id);
    if (id === "details") return "Saved";
    if (id === "go-live" && p.done === 0 && setup.reviewSentAt) return "In review";
    return `${p.done} of ${p.total}`;
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title={`Set up ${app.name}`} description="Get your closed test approved by Google, then join a cohort." />
      <SetupStepper viewing={stage} isDone={(id) => stageProgress(state, id).complete} detail={detail} onSelect={go} />
      <div ref={top} tabIndex={-1} className="outline-none">
        {stage === "details" && <AppForm app={app} onDone={() => go("console")} />}
        {stage === "console" && <ConsoleStage state={state} tick={tick} go={go} />}
        {stage === "closed-test" && <ClosedTestStage app={app} state={state} tick={tick} go={go} />}
        {stage === "go-live" && (
          <GoLiveStage app={app} state={state} reviewSentAt={setup.reviewSentAt} inCohort={inCohort} tick={tick} go={go} />
        )}
      </div>
    </div>
  );
}

/** Saves setup progress. Ticks show at once and are sent in order; the server's copy lands after the last one. */
function useSaveSetup(appId: string) {
  const qc = useQueryClient();
  const key = ["save-setup", appId];
  return useMutation<unknown, ApiError, SetupPatch, { before?: MyAppsData }>({
    mutationKey: key,
    scope: { id: key.join(":") },
    mutationFn: (patch) => fetchJSON(`/api/apps/${appId}/setup`, { method: "PATCH", body: JSON.stringify(patch) }),
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: APPS_KEY });
      const before = qc.getQueryData<MyAppsData>(APPS_KEY);
      qc.setQueryData<MyAppsData>(APPS_KEY, (d) => d && { ...d, apps: d.apps.map((a) => (a.id === appId ? applyPatch(a, patch) : a)) });
      return { before };
    },
    onError: (err, _patch, ctx) => {
      if (ctx?.before) qc.setQueryData(APPS_KEY, ctx.before);
      toast.error(err.fields ? Object.values(err.fields)[0] : `Couldn't save that. ${err.message}`);
    },
    onSettled: () => {
      if (qc.isMutating({ mutationKey: key }) === 1) return qc.invalidateQueries({ queryKey: APPS_KEY });
    },
  });
}

function applyPatch(app: AppDTO, patch: SetupPatch): AppDTO {
  if (!app.setup) return app;
  const steps = new Set(app.setup.doneSteps);
  for (const id of patch.steps ?? []) {
    if (patch.done ?? true) steps.add(id);
    else steps.delete(id);
  }
  return {
    ...app,
    googleGroupUrl: patch.googleGroupUrl ? (parseGoogleGroup(patch.googleGroupUrl)?.url ?? app.googleGroupUrl) : app.googleGroupUrl,
    setup: {
      doneSteps: [...steps],
      reviewSentAt: steps.has("send_review") ? (app.setup.reviewSentAt ?? new Date().toISOString()) : null,
    },
  };
}

type StageProps = {
  state: SetupState;
  tick: (steps: SetupStepId[], done: boolean) => void;
  go: (stage: SetupStageId) => void;
};

function ConsoleStage({ state, tick, go }: StageProps) {
  const p = stageProgress(state, "console");
  return (
    <Stage
      title="Finish setting up your app"
      intro="Google won't let you start a closed test until these are done. They're on your app's Dashboard in Play Console, in the same order."
      action={
        <a href={PLAY_CONSOLE} target="_blank" rel="noreferrer noopener" className={cn(buttonVariants({ variant: "outline" }))}>
          Open Play Console <ExternalLink data-icon="inline-end" aria-hidden />
        </a>
      }
      footer={
        <StageNav
          back={() => go("details")}
          next={() => go("closed-test")}
          left={p.total - p.done}
          extra={
            !p.complete && (
              <Button variant="ghost" onClick={() => tick(CONSOLE_STEPS.map((s) => s.id), true)}>
                <CheckCheck data-icon="inline-start" /> I&apos;ve done all {p.total}
              </Button>
            )
          }
        />
      }
    >
      <StepGroup title="Let us know about the content of your app" steps={APP_CONTENT_STEPS} state={state} tick={tick} />
      <StepGroup title="Manage how your app is organized and presented" steps={STORE_STEPS} state={state} tick={tick} />
    </Stage>
  );
}

function StepGroup({ title, steps, state, tick }: { title: string; steps: readonly (SetupStep & { id: SetupStepId })[] } & Pick<StageProps, "state" | "tick">) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{title}</legend>
      <div className="-mx-2.5 grid sm:grid-cols-2 sm:gap-x-4">
        {steps.map((s) => (
          <StepRow key={s.id} step={s} done={isStepDone(state, s.id)} onChange={(done) => tick([s.id], done)} />
        ))}
      </div>
    </fieldset>
  );
}

function ClosedTestStage({ app, state, tick, go }: StageProps & { app: AppDTO }) {
  const p = stageProgress(state, "closed-test");
  return (
    <Stage
      title="Get your closed test reviewed now"
      intro="Google's review can take up to 7 days, sometimes longer, and a cohort starts 24 hours after it's matched. So send the release first. Testers come in through a Google Group, which means you don't need to know who they are yet."
      action={
        <a href={PLAY_CONSOLE} target="_blank" rel="noreferrer noopener" className={cn(buttonVariants({ variant: "outline" }))}>
          Open Play Console <ExternalLink data-icon="inline-end" aria-hidden />
        </a>
      }
      footer={<StageNav back={() => go("console")} next={() => go("go-live")} left={p.total - p.done} />}
    >
      <ol className="-mx-2.5 space-y-1">
        {CLOSED_TEST_STEPS.map((s) => {
          const testers = s.id === "testers";
          return (
            <li key={s.id}>
              <StepRow
                step={s}
                done={isStepDone(state, s.id)}
                disabled={testers && !state.googleGroupUrl}
                onChange={(done) => tick([s.id], done)}
              />
              {testers && <GroupSetup key={app.googleGroupUrl ?? ""} app={app} />}
            </li>
          );
        })}
      </ol>
    </Stage>
  );
}

// Only what testers need to get in. With "Who can see group" on its default, people outside the
// group get "Content unavailable" instead of a join button.
const GROUP_SETTINGS = [
  ["Who can see group", "Anyone on the web"],
  ["Who can join group", "Anyone on the web can join"],
] as const;

/** The two settings to change, with a link straight to them once we know the group. */
function GroupSettings({ url }: { url?: string }) {
  return (
    <div className="space-y-2 text-sm">
      <p>
        Change these two in{" "}
        {url ? (
          <a
            href={`${url}/settings`}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
          >
            Group settings <ExternalLink className="size-3.5" aria-hidden />
          </a>
        ) : (
          <span className="font-semibold">Group settings</span>
        )}
        , under General. Testers can&apos;t join without them.
      </p>
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {GROUP_SETTINGS.map(([name, choice]) => (
          <div key={name}>
            <dt className="text-xs text-muted-foreground">{name}</dt>
            <dd className="font-medium">{choice}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        Leave the rest as it is. To hide testers&apos; emails from each other, you can also set Who can view members to Group
        owners.
      </p>
    </div>
  );
}

/** The Google Group behind the "Select testers" step: how to create it, its link, and the address Play Console wants. */
function GroupSetup({ app }: { app: AppDTO }) {
  const [value, setValue] = useState(app.googleGroupUrl ?? "");
  const [editing, setEditing] = useState(!app.googleGroupUrl);
  const [error, setError] = useState("");
  const save = useSaveSetup(app.id);
  const saved = app.googleGroupUrl ? parseGoogleGroup(app.googleGroupUrl) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const group = parseGoogleGroup(value);
    if (!group) {
      setError("Enter a link like https://groups.google.com/g/your-testers");
      return;
    }
    setError("");
    if (group.url === app.googleGroupUrl) setEditing(false);
    else save.mutate({ googleGroupUrl: group.url });
  };

  if (saved && !editing) {
    return (
      <div className="mr-2.5 mb-2 ml-10 space-y-4 rounded-xl bg-muted/60 p-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <p className="min-w-0 flex-1 basis-56">
            <span className="block text-xs text-muted-foreground">Paste this in Play Console</span>
            <span className="flex items-center gap-1">
              <span className="min-w-0 font-mono text-[0.8rem] break-all">{saved.email}</span>
              <CopyButton value={saved.email} label="Copy group address" />
            </span>
          </p>
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            Change group
          </Button>
        </div>
        <GroupSettings url={saved.url} />
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mr-2.5 mb-2 ml-10 space-y-4 rounded-xl bg-muted/60 p-3.5">
      <p className="text-sm">
        <a
          href="https://groups.google.com/my-groups"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-4 hover:underline"
        >
          Create a Google Group <ExternalLink className="size-3.5" aria-hidden />
        </a>{" "}
        for your testers, then paste its link here.
      </p>
      <Field
        label="Group link"
        htmlFor="googleGroupUrl"
        hint="Open the group and copy the link from your browser's address bar. The settings page link works too."
        error={error}
      >
        <div className="flex gap-2">
          <Input
            id="googleGroupUrl"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError("");
            }}
            aria-invalid={!!error}
            placeholder="https://groups.google.com/g/your-testers"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            className="font-mono text-[0.8rem] md:text-[0.8rem]"
          />
          <Button type="submit" disabled={save.isPending || !value.trim()}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </div>
      </Field>
      <GroupSettings url={parseGoogleGroup(value)?.url} />
    </form>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

function sentAgo(iso: string, now: number) {
  const days = Math.floor((now - new Date(iso).getTime()) / DAY_MS);
  return days <= 0 ? "Sent in the last 24 hours" : `Sent ${days} day${days === 1 ? "" : "s"} ago`;
}

function GoLiveStage({
  app,
  state,
  reviewSentAt,
  inCohort,
  tick,
  go,
}: StageProps & { app: AppDTO; reviewSentAt: string | null; inCohort: boolean }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [now] = useState(() => Date.now());
  const before = (["console", "closed-test"] as const).find((id) => !stageProgress(state, id).complete);
  const approved = isStepDone(state, "approved");
  const ready = isSetupComplete(state);

  const join = useMutation<{ status: string }, ApiError>({
    mutationFn: () => postJSON(`/api/apps/${app.id}/join`, {}),
    onSuccess: async ({ status }) => {
      toast.success(
        status === "queued"
          ? `${app.name} is queued. It starts matching when your other app is done.`
          : status === "testing"
            ? "Your cohort is ready. Install everyone's app to get started."
            : `${app.name} is in matchmaking`,
      );
      router.push(status === "testing" ? "/testing" : "/my-apps");
      await qc.invalidateQueries({ queryKey: APPS_KEY });
    },
    onError: (err) => toast.error(err.message),
  });

  if (before) {
    const left = stageProgress(state, before);
    return (
      <Stage
        title="Not quite yet"
        intro={
          before === "console"
            ? `There ${left.total - left.done === 1 ? "is 1 step" : `are ${left.total - left.done} steps`} left in Play Console setup before Google lets you start a closed test.`
            : "Send your closed testing release to Google first. Then follow its review here."
        }
      >
        <Button onClick={() => go(before)}>
          {before === "console" ? "Go to Play Console setup" : "Go to closed test"} <ArrowRight data-icon="inline-end" />
        </Button>
      </Stage>
    );
  }

  const [approvedStep, linkStep] = GO_LIVE_STEPS;
  return (
    <div className="space-y-4">
      <Stage
        title={approved ? "Check your testing link" : "Waiting for Google"}
        intro={
          approved
            ? "This is the link your cohort will use. Open it yourself first, with an account that's in your group. You're in it already if you created it."
            : "Reviews take from a few hours to 7 days, sometimes longer. You can leave this page. Your progress is saved."
        }
        action={
          approved ? undefined : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-3 py-1 text-sm font-medium text-warning-foreground">
              <Clock className="size-4" aria-hidden /> {reviewSentAt ? sentAgo(reviewSentAt, now) : "In review"}
            </span>
          )
        }
      >
        <div className="-mx-2.5 space-y-1">
          <StepRow step={approvedStep} done={approved} onChange={(done) => tick(["approved"], done)} />
          <StepRow
            step={linkStep}
            done={isStepDone(state, "opt_in_works")}
            disabled={!approved}
            onChange={(done) => tick(["opt_in_works"], done)}
          />
          {approved && (
            <div className="mr-2.5 ml-10 flex flex-wrap items-center gap-2">
              <a href={app.optInUrl} target="_blank" rel="noreferrer noopener" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                Open testing link <ExternalLink data-icon="inline-end" aria-hidden />
              </a>
              <CopyButton value={app.optInUrl} label="Copy testing link" showLabel />
              <p className="basis-full text-xs text-muted-foreground">
                It can take a few hours after approval before the link works.
              </p>
            </div>
          )}
        </div>
        {!ready && (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 text-muted-foreground"
            onClick={() => {
              tick(["send_review", "approved", "opt_in_works"], false);
              go("closed-test");
            }}
          >
            <RotateCcw data-icon="inline-start" /> Google asked for changes
          </Button>
        )}
      </Stage>

      <section
        aria-labelledby="join"
        className={cn("rounded-2xl p-5 sm:p-6", ready ? "bg-panel text-panel-foreground" : "border border-dashed text-muted-foreground")}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 id="join" className={cn("font-display text-xl font-semibold", ready ? "text-panel-foreground" : "text-foreground")}>
              {ready ? "You're ready for a cohort" : "Then join matchmaking"}
            </h2>
            <p className={cn("max-w-[58ch] text-sm", ready && "text-panel-foreground/80")}>
              When 16 developers are matched, you get 24 hours to join each other&apos;s groups and install the apps. Then 15 days of
              testing begin.
              {ready && inCohort && " You're in a running cohort now, so this app waits in the queue until it ends."}
            </p>
          </div>
          <Button
            variant={ready ? "panel" : "outline"}
            size="lg"
            className="w-full sm:w-fit"
            disabled={!ready || join.isPending || join.isSuccess}
            onClick={() => join.mutate()}
          >
            {join.isPending ? "Joining…" : "Join matchmaking"}
          </Button>
        </div>
      </section>
    </div>
  );
}

/** One stage's card: heading, short reason, the steps, and where to go next. */
function Stage({
  title,
  intro,
  action,
  footer,
  children,
}: {
  title: string;
  intro: string;
  action?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby="stage" className="rounded-2xl border bg-card">
      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between sm:gap-6">
          <div className="space-y-1">
            <h2 id="stage" className="font-display text-xl font-semibold text-balance">
              {title}
            </h2>
            <p className="max-w-[62ch] text-sm text-muted-foreground">{intro}</p>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children}
      </div>
      {footer && <div className="border-t bg-muted/40 px-4 py-3 sm:px-6">{footer}</div>}
    </section>
  );
}

function StageNav({ back, next, left, extra }: { back: () => void; next: () => void; left: number; extra?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" onClick={back} className="-ml-2">
        <ArrowLeft data-icon="inline-start" /> Back
      </Button>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {extra}
        <Button onClick={next} disabled={left > 0}>
          {left > 0 ? `${left} left` : "Continue"} <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </div>
  );
}

function StepRow({
  step,
  done,
  disabled,
  onChange,
}: {
  step: SetupStep;
  done: boolean;
  disabled?: boolean;
  onChange: (done: boolean) => void;
}) {
  // The saved state arrives a moment after the click, so show the tick right away and follow the saved state from there.
  const [checked, setChecked] = useState(done);
  const [saved, setSaved] = useState(done);
  if (saved !== done) {
    setSaved(done);
    setChecked(done);
  }

  return (
    <label
      className={cn(
        "flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition-colors",
        disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-muted/60",
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 size-4.5 shrink-0 accent-primary disabled:opacity-50"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          setChecked(e.target.checked);
          onChange(e.target.checked);
        }}
      />
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm font-medium", (checked || disabled) && "text-muted-foreground")}>{step.title}</span>
        <span className="block max-w-[80ch] text-xs text-muted-foreground">{step.tip}</span>
      </span>
    </label>
  );
}
