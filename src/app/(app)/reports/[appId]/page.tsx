import { Check, Minus } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";
import { type ReportCell, type ReportPost, getAppReport, reportCsv } from "@/lib/report";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ReportActions } from "./report-actions";

export const metadata: Metadata = { title: "Testing report" };

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const date = (d: Date) => DATE.format(d);
const dateTime = (d: Date) => `${DATE_TIME.format(d)} UTC`;

export default async function ReportPage({ params }: PageProps<"/reports/[appId]">) {
  const me = await requireUser();
  const { appId } = await params;
  if (!z.uuid().safeParse(appId).success) notFound();
  const r = await getAppReport(me.id, appId);
  if (!r) notFound();

  const c = r.cohort;
  const done = c.phase === "completed";
  const slug = r.app.packageName.replace(/[^a-z0-9.]+/gi, "-");
  const days = Array.from({ length: c.totalDays }, (_, i) => i + 1);

  const summary = [
    ["Prep started", dateTime(c.formedAt)],
    ["Day 1 started", dateTime(c.testingStartsAt)],
    [done ? "Day 15 ended" : "Day 15 ends", dateTime(c.endsAt)],
    ["Testers", `${r.totals.testers}${r.totals.replacements ? ` (${r.totals.replacements} replacement${r.totals.replacements === 1 ? "" : "s"})` : ""}`],
    ["Install confirmed", `${r.totals.installed} of ${r.totals.testers}`],
    ["Checked in on 14+ days", `${r.totals.fourteenPlus} of ${r.totals.testers}`],
    ["Check-ins recorded", String(r.totals.checkIns)],
    ["Feedback notes", String(r.totals.feedback)],
  ] as const;

  return (
    <div className="mx-auto max-w-5xl">
      <ReportActions fileName={slug} csv={reportCsv(r)} />

      <article className="space-y-10 rounded-2xl border bg-card p-5 sm:p-8 print:space-y-7 print:rounded-none print:border-0 print:p-0">
        <header className="space-y-4 border-b pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Closed testing report</p>
            <Badge variant={done ? "signal" : "success"}>{done ? "Cycle completed" : c.phase === "prep" ? "Prep" : `In progress · Day ${c.day} of ${c.totalDays}`}</Badge>
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-3xl font-bold md:text-[2.5rem] md:leading-[1.05]">{r.app.name}</h1>
            <p className="font-mono text-sm text-muted-foreground">{r.app.packageName}</p>
          </div>
          <p className="max-w-[70ch] text-sm text-muted-foreground">
            Developer {r.app.developer} took part in a {c.totalDays}-day reciprocal testing cohort on Closed Testing
            Circle: a 24-hour prep window to install the app, then {c.totalDays} days of daily check-ins and feedback.
            Generated {dateTime(r.generatedAt)}. All times are UTC.
          </p>
        </header>

        <section aria-labelledby="r-summary" className="space-y-3 break-inside-avoid">
          <h2 id="r-summary" className="font-display text-xl font-semibold">Summary</h2>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {summary.map(([label, value]) => (
              <div key={label} className="rounded-xl border px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="r-testers" className="space-y-3">
          <h2 id="r-testers" className="font-display text-xl font-semibold">Testers</h2>
          <p className="text-sm text-muted-foreground">
            Testers are listed by first name and a label only; emails aren&apos;t included. A replacement joined after a
            tester left and has their own opt-in period, starting on the day shown.
          </p>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Tester</th>
                  <th className="px-3 py-2 font-medium">Joined</th>
                  <th className="px-3 py-2 font-medium">Role</th>
                  <th className="px-3 py-2 font-medium">Install confirmed</th>
                  <th className="px-3 py-2 text-right font-medium">Days checked in</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {r.testers.map((t) => (
                  <tr key={t.label} className="break-inside-avoid">
                    <td className="px-3 py-2 font-medium whitespace-nowrap">
                      <span className="font-mono text-xs text-muted-foreground">{t.label}</span> {t.name}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap tabular">{date(t.joinedAt)}</td>
                    <td className="px-3 py-2">
                      {t.isReplacement ? `Replacement · own period from Day ${t.firstDay}` : "Original member"}
                      {t.status !== "active" && <span className="text-muted-foreground"> · {t.status}</span>}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap tabular">{t.installedAt ? dateTime(t.installedAt) : "Not confirmed"}</td>
                    <td className="px-3 py-2 text-right tabular">
                      {t.daysTested}
                      <span className="text-muted-foreground"> / {Math.max(t.daysDue, t.daysTested)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="r-matrix" className="space-y-3">
          <h2 id="r-matrix" className="font-display text-xl font-semibold">Daily check-ins</h2>
          <p className="text-sm text-muted-foreground">
            A check means the tester marked the app tested that cohort day. Hover a check on screen for its time.
          </p>
          <div className="overflow-x-auto rounded-xl border [print-color-adjust:exact]">
            <table className="w-full text-center text-xs tabular">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Tester</th>
                  {days.map((d) => (
                    <th key={d} className="w-7 px-0.5 py-2 font-medium">{d}</th>
                  ))}
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {r.testers.map((t) => (
                  <tr key={t.label} className="break-inside-avoid">
                    <td className="px-3 py-1.5 text-left font-medium whitespace-nowrap">
                      <span className="font-mono text-muted-foreground">{t.label}</span> {t.name}
                    </td>
                    {t.cells.map((cell, i) => {
                      const at = t.checkIns.get(i + 1);
                      return (
                        <td key={i} className="px-0.5 py-1.5" title={at ? `Day ${i + 1}: ${dateTime(at)}` : `Day ${i + 1}: ${CELL_LABEL[cell]}`}>
                          <Cell cell={cell} />
                        </td>
                      );
                    })}
                    <td className="px-3 py-1.5 text-right font-semibold">{t.daysTested}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <li className="inline-flex items-center gap-1.5"><Cell cell="done" /> Checked in</li>
            <li className="inline-flex items-center gap-1.5"><Cell cell="missed" /> No check-in</li>
            <li className="inline-flex items-center gap-1.5"><Cell cell="not-joined" /> Before the tester joined</li>
            {!done && <li className="inline-flex items-center gap-1.5"><Cell cell="upcoming" /> Not reached yet</li>}
          </ul>
        </section>

        <section aria-labelledby="r-feedback" className="space-y-4">
          <h2 id="r-feedback" className="font-display text-xl font-semibold">Feedback by day</h2>
          {r.feedbackByDay.length === 0 ? (
            <p className="text-sm text-muted-foreground">No written feedback was posted.</p>
          ) : (
            r.feedbackByDay.map(({ day, posts }) => (
              <div key={day} className="space-y-2">
                <h3 className="text-sm font-semibold">Day {day}</h3>
                <ul className="space-y-2">
                  {posts.map((p, i) => (
                    <li key={i}>
                      <Post post={p} />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>

        <section aria-labelledby="r-questions" className="space-y-3">
          <h2 id="r-questions" className="font-display text-xl font-semibold">Questions and discussion</h2>
          {r.questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No other threads were started.</p>
          ) : (
            <ul className="space-y-2">
              {r.questions.map((p, i) => (
                <li key={i}>
                  <Post post={p} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className="border-t pt-5 text-xs text-muted-foreground">
          These are Closed Testing Circle&apos;s own records of installs, check-ins and feedback, as reported by
          testers on this platform. They can&apos;t confirm a tester&apos;s Google Play opt-in status, and they are not
          official Google verification or a guarantee of production access. Check your testers&apos; opt-in status in
          Google Play Console.
        </footer>
      </article>
    </div>
  );
}

const CELL_LABEL: Record<ReportCell, string> = {
  done: "checked in",
  missed: "no check-in",
  today: "today, not checked in yet",
  upcoming: "not reached yet",
  "not-joined": "before the tester joined",
};

function Cell({ cell }: { cell: ReportCell }) {
  return (
    <span
      aria-label={CELL_LABEL[cell]}
      className={cn(
        "mx-auto grid size-5 place-items-center rounded",
        cell === "done" && "bg-success-soft text-success-foreground",
        cell === "missed" && "bg-warning-soft text-warning-foreground",
        cell === "today" && "border border-primary",
        cell === "upcoming" && "border border-dashed",
        cell === "not-joined" && "bg-muted text-muted-foreground",
      )}
    >
      {cell === "done" ? <Check className="size-3" aria-hidden /> : cell === "missed" || cell === "not-joined" ? <Minus className="size-3" aria-hidden /> : null}
    </span>
  );
}

function Post({ post: p }: { post: ReportPost }) {
  return (
    <div className="break-inside-avoid rounded-xl border p-3 text-sm">
      <p className="text-xs text-muted-foreground">
        <span className={cn("font-semibold", p.isDeveloper ? "text-primary" : "text-foreground")}>{p.author}</span> · {dateTime(p.at)}
      </p>
      <p className="mt-1 whitespace-pre-wrap">{p.body}</p>
      {p.replies.length > 0 && (
        <ul className="mt-2 space-y-2 border-l-2 pl-3">
          {p.replies.map((reply, i) => (
            <li key={i}>
              <p className="text-xs text-muted-foreground">
                <span className={cn("font-semibold", reply.isDeveloper ? "text-primary" : "text-foreground")}>{reply.author}</span> ·{" "}
                {dateTime(reply.at)}
              </p>
              <p className="whitespace-pre-wrap">{reply.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
