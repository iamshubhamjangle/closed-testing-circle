"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, Smartphone } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { App } from "@/db/schema";
import { APPS_KEY } from "@/lib/query-keys";
import { AppForm } from "./app-form";

export type AppDTO = Omit<App, "createdAt" | "updatedAt"> & { createdAt: string; updatedAt: string };



const STATUS_LABEL: Record<App["status"], string> = {
  draft: "Draft",
  ready: "Ready for matchmaking",
  in_matchmaking: "In matchmaking",
  testing: "Testing",
  completed: "Completed",
};

export function MyApps() {
  const [adding, setAdding] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: APPS_KEY,
    queryFn: async (): Promise<AppDTO[]> => {
      const res = await fetch("/api/apps");
      if (!res.ok) throw new Error("Failed to load apps");
      return (await res.json()).apps;
    },
  });

  if (adding) {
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
          <Button onClick={() => setAdding(true)}>
            <Plus data-icon="inline-start" /> Add app
          </Button>
        }
      />

      {isPending ? (
        <div className="space-y-3" aria-busy>
          {[0, 1].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border p-6 text-center text-sm">
          <p className="text-muted-foreground">Couldn&apos;t load your apps.</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : data.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Smartphone className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden />
          <p className="font-medium">No apps yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Add your first app to get ready for a testing cohort.
          </p>
          <Button className="mt-4" onClick={() => setAdding(true)}>
            Add your first app
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((a) => (
            <li key={a.id}>
              <Card className="h-full">
                <CardContent className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-medium">{a.name}</h2>
                      <p className="truncate font-mono text-xs text-muted-foreground">{a.packageName}</p>
                    </div>
                    <Badge variant={a.status === "ready" ? "default" : "secondary"} className="shrink-0">
                      {STATUS_LABEL[a.status]}
                    </Badge>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{a.description}</p>
                  <p className="text-xs text-muted-foreground">Android {a.minAndroidVersion}+</p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
