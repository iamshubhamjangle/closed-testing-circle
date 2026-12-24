import { Check } from "lucide-react";
import { SETUP_STAGES, type SetupStageId } from "@/lib/play-setup";
import { cn } from "@/lib/utils";

const SHORT: Record<SetupStageId, string> = {
  details: "Details",
  console: "Console",
  "closed-test": "Test",
  "go-live": "Join",
};

/** The four onboarding stages. Looks like the cohort phase stepper; each stage opens on click once the app exists. */
export function SetupStepper({
  viewing,
  isDone,
  detail,
  onSelect,
}: {
  viewing: SetupStageId;
  isDone: (stage: SetupStageId) => boolean;
  /** Short progress line under a stage, e.g. "7 of 12". */
  detail: (stage: SetupStageId) => string;
  /** Left out while adding a new app: there's nothing to open yet. */
  onSelect?: (stage: SetupStageId) => void;
}) {
  return (
    <nav aria-label="App setup" className="mb-6">
      <ol className="grid grid-cols-4 gap-1">
        {SETUP_STAGES.map((s, i) => {
          const active = s.id === viewing;
          const done = isDone(s.id);
          const last = i === SETUP_STAGES.length - 1;
          const content = (
            <>
              <span
                className={cn(
                  "relative grid size-7 place-items-center rounded-full border text-xs font-bold tabular transition-colors",
                  done ? "border-success/40 bg-success-soft text-success-foreground" : "bg-card text-muted-foreground",
                  active && !done && "border-primary bg-primary text-primary-foreground",
                  active && "ring-4 ring-primary/20",
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
              </span>
              <span
                className={cn(
                  "mt-2 block truncate text-xs font-semibold sm:text-sm",
                  active ? "text-foreground" : done ? "text-success-foreground" : "text-muted-foreground",
                )}
              >
                <span className="sm:hidden">{SHORT[s.id]}</span>
                <span className="hidden sm:inline">{s.label}</span>
                {done && <span className="sr-only"> (done)</span>}
              </span>
              <span
                className={cn(
                  "block truncate text-[0.7rem] tabular sm:text-xs",
                  active ? "font-medium text-primary" : "text-muted-foreground",
                )}
              >
                {detail(s.id)}
              </span>
            </>
          );
          return (
            <li key={s.id} className="relative min-w-0" aria-current={active ? "step" : undefined}>
              {!last && (
                <span
                  aria-hidden
                  className={cn("absolute top-3.5 right-1 left-9 h-0.5 rounded-full", done ? "bg-success" : "bg-border")}
                />
              )}
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(s.id)}
                  className="block w-full min-w-0 rounded-lg text-left outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
