"use client";

import { useQuery } from "@tanstack/react-query";
import type { App } from "@/db/schema";
import type { AppSetupDTO } from "@/lib/app-setup";
import type { CohortSummary } from "@/lib/cohorts";
import { fetchJSON } from "@/lib/fetch-json";
import { APPS_KEY } from "@/lib/query-keys";

export type AppDTO = Omit<App, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
  /** Onboarding progress; null once the app has finished setup. */
  setup: AppSetupDTO | null;
};

export type MyAppsData = { apps: AppDTO[]; found: number; cohort: CohortSummary | null; canAddApp: boolean };

/** The user's apps. My Apps and the setup pages share this, so ticking a step updates both. */
export function useMyApps({ refetchInterval }: { refetchInterval?: number } = {}) {
  return useQuery({ queryKey: APPS_KEY, queryFn: () => fetchJSON<MyAppsData>("/api/apps"), refetchInterval });
}
