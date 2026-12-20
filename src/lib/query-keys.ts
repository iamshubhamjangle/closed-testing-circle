export const APPS_KEY = ["apps"] as const;
export const COHORT_KEY = ["cohort"] as const;
export const threadsKey = (appId: string) => ["threads", appId] as const;
export const REPLACEMENTS_KEY = ["replacements"] as const;
