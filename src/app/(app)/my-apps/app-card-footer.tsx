"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { type ApiError, fetchJSON } from "@/lib/fetch-json";
import { APPS_KEY } from "@/lib/query-keys";
import type { AppDTO } from "./use-my-apps";

type Action = "remove" | "delete";

/** A waiting app can leave matching, and a draft can be deleted. Later on, neither is possible. */
function actionFor(status: AppDTO["status"]): Action | null {
  if (status === "in_matchmaking" || status === "queued") return "remove";
  return status === "draft" ? "delete" : null;
}

/** The bottom bar of an app card: its links, plus the way out, which asks once before it acts. */
export function AppCardFooter({ app, children }: { app: AppDTO; children: React.ReactNode }) {
  const qc = useQueryClient();
  const action = actionFor(app.status);
  // Remembers which action was asked about: if the app's status changes meanwhile, the question goes away.
  const [asking, setAsking] = useState<Action | null>(null);
  const [cancelled, setCancelled] = useState(false);

  const run = useMutation<{ nowMatching?: string | null }, ApiError, Action>({
    mutationFn: (a) => fetchJSON(a === "remove" ? `/api/apps/${app.id}/join` : `/api/apps/${app.id}`, { method: "DELETE" }),
    onSuccess: ({ nowMatching }, a) => {
      toast.success(
        a === "delete"
          ? `${app.name} is deleted`
          : `${app.name} is out of matching.${nowMatching ? ` ${nowMatching} is matching now.` : ""}`,
      );
    },
    onError: (err) => toast.error(err.message),
    onSettled: async () => {
      await qc.invalidateQueries({ queryKey: APPS_KEY });
      setAsking(null);
    },
  });

  if (action && asking === action) {
    return (
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-2.5" role="group" aria-label={app.name}>
        <p className="min-w-0 flex-1 basis-52 text-xs text-muted-foreground">
          {action === "delete"
            ? "Delete this app and its setup progress? This can't be undone."
            : "Take this app out of matching? It goes back to setup, and your progress is kept."}
        </p>
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            autoFocus
            disabled={run.isPending}
            onClick={() => {
              setCancelled(true);
              setAsking(null);
            }}
          >
            Cancel
          </Button>
          <Button variant="destructive" size="sm" disabled={run.isPending} onClick={() => run.mutate(action)}>
            {action === "delete" ? "Delete app" : "Remove"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-auto flex flex-wrap items-center gap-x-1 gap-y-1 border-t bg-muted/40 px-3 py-2 text-xs">
      {action === "delete" && <AskButton label="Delete" name={app.name} focus={cancelled} onClick={() => setAsking(action)} />}
      {children}
      {action === "remove" && (
        <AskButton label="Remove from matching" name={app.name} focus={cancelled} onClick={() => setAsking(action)} className="ml-auto" />
      )}
    </div>
  );
}

function AskButton({ label, name, focus, onClick, className }: { label: string; name: string; focus: boolean; onClick: () => void; className?: string }) {
  return (
    // After "Cancel", keyboard focus comes back here.
    <Button variant="ghost" size="sm" autoFocus={focus} aria-label={`${label}: ${name}`} onClick={onClick} className={`text-muted-foreground ${className ?? ""}`}>
      {label}
    </Button>
  );
}
