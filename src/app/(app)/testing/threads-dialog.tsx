"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CornerDownRight, MessagesSquare, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppMonogram } from "@/components/app-monogram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CohortAppDTO, ThreadDTO, ThreadPostDTO } from "@/lib/cohorts";
import { fetchJSON, postJSON } from "@/lib/fetch-json";
import { COHORT_KEY, threadsKey } from "@/lib/query-keys";
import { cn } from "@/lib/utils";

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
function ago(iso: string) {
  const s = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  if (Math.abs(s) < 60) return "just now";
  const m = Math.round(s / 60);
  if (Math.abs(m) < 60) return rtf.format(m, "minute");
  const h = Math.round(m / 60);
  if (Math.abs(h) < 24) return rtf.format(h, "hour");
  return rtf.format(Math.round(h / 24), "day");
}

/** Threads: per-app feedback and Q&A for the whole cohort. Replies are one level deep. */
export function ThreadsDialog({
  app,
  readOnly,
  onOpenChange,
}: {
  app: CohortAppDTO | null;
  readOnly: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={!!app} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-[2px] transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l bg-background shadow-xl outline-none transition-transform data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full">
          {app && <ThreadsPanel app={app} readOnly={readOnly} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ThreadsPanel({ app, readOnly }: { app: CohortAppDTO; readOnly: boolean }) {
  const qc = useQueryClient();
  const { data, isPending, isError } = useQuery({
    queryKey: threadsKey(app.id),
    queryFn: () => fetchJSON<{ threads: ThreadDTO[] }>(`/api/cohort/apps/${app.id}/threads`),
    refetchInterval: 15_000,
  });

  const post = useMutation({
    mutationFn: (body: { body: string; parentId?: string }) => postJSON(`/api/cohort/apps/${app.id}/threads`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: threadsKey(app.id) });
      qc.invalidateQueries({ queryKey: COHORT_KEY });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <header className="flex items-start gap-3 border-b p-4">
        <AppMonogram name={app.name} seed={app.packageName} />
        <div className="min-w-0 flex-1">
          <Dialog.Title className="truncate font-display text-lg font-semibold leading-tight">
            {app.name}: feedback &amp; threads
          </Dialog.Title>
          <Dialog.Description className="text-xs text-muted-foreground">
            Feedback and questions, visible to everyone in your cohort. Check-in feedback is marked Feedback.
            {" "}{app.isMine ? "Your" : `${app.ownerName}'s`} replies are marked Developer.
          </Dialog.Description>
        </div>
        <Dialog.Close render={<Button variant="ghost" size="icon-sm" aria-label="Close threads" />}>
          <X />
        </Dialog.Close>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!readOnly && (
          <Composer
            placeholder={app.isMine ? "Ask your testers something…" : `Feedback or a question for ${app.ownerName}…`}
            submitLabel="Post thread"
            pending={post.isPending}
            onSubmit={(body) => post.mutateAsync({ body })}
          />
        )}

        {isPending ? (
          <div className="space-y-2" aria-busy>
            {[0, 1].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-muted-foreground">Couldn&apos;t load threads.</p>
        ) : data.threads.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed p-6 text-center text-sm text-muted-foreground">
            <MessagesSquare className="mx-auto mb-2 size-6" aria-hidden />
            No threads yet. Start one with feedback or a question.
          </div>
        ) : (
          <ul className="space-y-3">
            {data.threads.map((t) => (
              <Thread key={t.id} thread={t} readOnly={readOnly} onReply={(body) => post.mutateAsync({ body, parentId: t.id })} pending={post.isPending} />
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function Thread({
  thread,
  readOnly,
  onReply,
  pending,
}: {
  thread: ThreadDTO;
  readOnly: boolean;
  onReply: (body: string) => Promise<unknown>;
  pending: boolean;
}) {
  const [replying, setReplying] = useState(false);
  return (
    <li className={cn("rounded-xl border bg-card p-3", thread.feedbackDay && "border-l-4 border-l-primary")}>
      <Post post={thread} />
      {thread.replies.length > 0 && (
        <ul className="mt-3 space-y-3 border-l-2 pl-3">
          {thread.replies.map((r) => (
            <li key={r.id}>
              <Post post={r} />
            </li>
          ))}
        </ul>
      )}
      {!readOnly &&
        (replying ? (
          <div className="mt-3 pl-3">
            <Composer
              autoFocus
              placeholder="Reply in thread…"
              submitLabel="Reply"
              pending={pending}
              onSubmit={async (body) => {
                await onReply(body);
                setReplying(false);
              }}
              onCancel={() => setReplying(false)}
            />
          </div>
        ) : (
          <Button variant="ghost" size="xs" className="mt-2" onClick={() => setReplying(true)}>
            <CornerDownRight data-icon="inline-start" />
            Reply
          </Button>
        ))}
    </li>
  );
}

function Post({ post }: { post: ThreadPostDTO }) {
  return (
    <div className="space-y-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-semibold text-foreground">{post.author}</span>
        {post.isAppOwner && <Badge variant="signal" className="h-5 px-2 text-[0.65rem]">Developer</Badge>}
        {post.feedbackDay && (
          <Badge className="h-5 px-2 text-[0.65rem]">Feedback · Day {post.feedbackDay}</Badge>
        )}
        <span className="text-muted-foreground">{ago(post.createdAt)}</span>
      </p>
      <p className="whitespace-pre-wrap break-words text-sm">{post.body}</p>
    </div>
  );
}

function Composer({
  placeholder,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
  autoFocus,
}: {
  placeholder: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: (body: string) => Promise<unknown>;
  onCancel?: () => void;
  autoFocus?: boolean;
}) {
  const [body, setBody] = useState("");
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim()) return;
        try {
          await onSubmit(body.trim());
          setBody("");
        } catch {
          // Shown by the mutation's toast.
        }
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        maxLength={2000}
        aria-label={placeholder}
        autoFocus={autoFocus}
        className="min-h-20"
      />
      <div className={cn("flex justify-end gap-2")}>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="sm" disabled={pending || !body.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
