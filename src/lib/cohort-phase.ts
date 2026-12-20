// Cohort timing, shared by server and client. No cron: the phase is derived from formedAt.
//   prep      first 24h after the cohort forms (install everyone's app)
//   testing   Day 1..15, each 24h long, starting when prep ends
//   completed after Day 15

export const COHORT_SIZE = 16;
export const TEST_DAYS = 15;
export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;
export const PREP_MS = 24 * HOUR_MS;
/** A member who misses this many check-in days becomes inactive. */
export const MISSED_DAYS_LIMIT = 2;
/** When active members fall to this number, a replacement search starts. */
export const REPLACEMENT_THRESHOLD = 14;
/** Feedback is mandatory for check-ins on the last day. */
export const MIN_FEEDBACK_CHARS = 10;

export type CohortPhase = "prep" | "testing" | "completed";

export type PhaseInfo = {
  phase: CohortPhase;
  /** 0 during prep, 1..15 while testing, 15 once completed. */
  day: number;
  /** When Day 1 starts. */
  testingStartsAt: number;
  /** When the current phase or day ends (null once completed). */
  nextAt: number | null;
  endsAt: number;
};

export function cohortPhase(formedAt: Date | string | number, now: number): PhaseInfo {
  const formed = new Date(formedAt).getTime();
  const testingStartsAt = formed + PREP_MS;
  const endsAt = testingStartsAt + TEST_DAYS * DAY_MS;
  if (now < testingStartsAt) return { phase: "prep", day: 0, testingStartsAt, nextAt: testingStartsAt, endsAt };
  const day = Math.floor((now - testingStartsAt) / DAY_MS) + 1;
  if (day > TEST_DAYS) return { phase: "completed", day: TEST_DAYS, testingStartsAt, nextAt: null, endsAt };
  return { phase: "testing", day, testingStartsAt, nextAt: testingStartsAt + day * DAY_MS, endsAt };
}

/** The first cohort day a member is accountable for (replacements start on the next full day). */
export function firstAccountableDay(formedAt: Date | string | number, joinedAt: Date | string | number) {
  const testingStartsAt = new Date(formedAt).getTime() + PREP_MS;
  const joined = new Date(joinedAt).getTime();
  if (joined <= testingStartsAt) return 1;
  return Math.floor((joined - testingStartsAt) / DAY_MS) + 2;
}

/** "3h 12m", "12m 05s" style countdown. */
export function formatCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}
