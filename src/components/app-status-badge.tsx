import { Badge } from "@/components/ui/badge";
import { statusLabel } from "@/lib/app-status";
import { COHORT_PEERS_CLIENT } from "@/lib/constants";
import { SETUP_STAGES, type SetupState, currentStage, isStepDone, setupTotals } from "@/lib/play-setup";
import { cn } from "@/lib/utils";

type Variant = "secondary" | "accent" | "warning" | "success" | "signal" | "outline";

// Colour by meaning: warning is waiting on others, success is underway, signal is done.
const VARIANT: Record<string, Variant> = {
  draft: "outline",
  ready: "accent",
  in_matchmaking: "warning",
  queued: "secondary",
  testing: "success",
  completed: "signal",
  dropped: "outline",
};

/** App status chip. Labels come from lib/app-status; this only decides colour. */
export function AppStatusBadge({ status, found, className }: { status: string; found: number; className?: string }) {
  const matching = status === "in_matchmaking";
  return (
    <Badge variant={VARIANT[status] ?? "secondary"} className={cn("shrink-0", className)}>
      {matching && (
        <span className="relative flex size-1.5" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-warning opacity-70 motion-reduce:hidden" />
          <span className="relative inline-flex size-1.5 rounded-full bg-warning" />
        </span>
      )}
      {statusLabel(status, found)}
    </Badge>
  );
}

/** How far a draft app is through onboarding, and what it's waiting on. */
export function SetupProgress({ state, inReview, className }: { state: SetupState; inReview: boolean; className?: string }) {
  const { done, total } = setupTotals(state);
  const stage = currentStage(state);
  const i = SETUP_STAGES.findIndex((s) => s.id === stage);
  return (
    <div className={cn("space-y-1", className)}>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-label="Setup steps done"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round((done / total) * 100)}%` }} />
      </div>
      <p className="text-[0.7rem] text-muted-foreground tabular">
        {done === total
          ? "Setup done. Join matchmaking next."
          : stage === "go-live" && inReview && !isStepDone(state, "approved")
            ? "Waiting for Google's review"
            : `Step ${i + 1} of ${SETUP_STAGES.length}: ${SETUP_STAGES[i].label}, ${done} of ${total} done`}
      </p>
    </div>
  );
}

/** Thin bar showing how many of the 15 cohort peers have been found. */
export function MatchProgress({ found, className }: { found: number; className?: string }) {
  const pct = Math.min(100, Math.round((found / COHORT_PEERS_CLIENT) * 100));
  return (
    <div className={cn("space-y-1", className)}>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-warning-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={COHORT_PEERS_CLIENT}
        aria-valuenow={found}
        aria-label="Cohort members found"
      >
        <div className="h-full rounded-full bg-warning transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[0.7rem] text-muted-foreground tabular">
        {found} of {COHORT_PEERS_CLIENT} cohort members found
      </p>
    </div>
  );
}
