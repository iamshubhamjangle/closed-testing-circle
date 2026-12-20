import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const rows = [
    ["Name", user.name],
    ["Email", `${user.email} (private)`],
  ];

  return (
    <>
      <PageHeader title="Profile" description="Points, ranking and history will appear here." />
      <div className="grid gap-4 md:grid-cols-[minmax(0,26rem)_1fr]">
        <Card className="gap-0 rounded-2xl py-0">
          <div className="flex items-center gap-4 border-b bg-panel p-5 text-panel-foreground">
            <Avatar className="size-14 ring-4 ring-panel-foreground/20">
              {user.image && <AvatarImage src={user.image} alt="" referrerPolicy="no-referrer" />}
              <AvatarFallback className="bg-signal font-display text-xl font-bold text-signal-foreground">
                {user.name.trim().slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold text-panel-foreground">{user.name}</p>
              <p className="text-sm text-panel-foreground/80">Member</p>
            </div>
          </div>
          <CardContent className="p-5">
            <dl className="space-y-3 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <div className="grid content-start gap-3 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
          {[
            ["Points", "bg-accent text-accent-foreground"],
            ["Cycles completed", "bg-success-soft text-success-foreground"],
            ["Ranking", "bg-warning-soft text-warning-foreground"],
          ].map(([label, tone]) => (
            <div key={label} className={`rounded-2xl p-4 ${tone}`}>
              <p className="text-sm font-medium">{label}</p>
              <p className="mt-1 font-display text-2xl font-bold">Soon</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
