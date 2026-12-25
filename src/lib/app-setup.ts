import "server-only";
import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { app, appSetup, cohort, cohortMember, type App } from "@/db/schema";
import { formCohorts, lock, type Tx } from "./cohort-core";
import { ACTIVE_STATUSES } from "./matchmaking";
import { isSetupComplete } from "./play-setup";
import type { AppData } from "./validators";

/** Onboarding progress as sent to the client. */
export type AppSetupDTO = { doneSteps: string[]; reviewSentAt: string | null };

export type SetupResult<T> = { ok: true; value: T } | { ok: false; status: 404 | 409; error: string };

const NOT_FOUND = { ok: false, status: 404, error: "App not found" } as const;
const NOT_DRAFT = { ok: false, status: 409, error: "This app has already finished setup" } as const;

/** The setup of each draft app in the list. Other apps have finished it, so they're left out. */
export async function getDraftSetups(apps: Pick<App, "id" | "status">[]) {
  const drafts = apps.filter((a) => a.status === "draft").map((a) => a.id);
  const setups = new Map<string, AppSetupDTO>(drafts.map((id) => [id, { doneSteps: [], reviewSentAt: null }]));
  if (drafts.length === 0) return setups;
  const rows = await db.select().from(appSetup).where(inArray(appSetup.appId, drafts));
  for (const r of rows) {
    setups.set(r.appId, { doneSteps: r.doneSteps, reviewSentAt: r.reviewSentAt?.toISOString() ?? null });
  }
  return setups;
}

/** The user's own app, locked for update so quick ticks can't overwrite each other. */
async function ownApp(tx: Tx, userId: string, appId: string) {
  const [row] = await tx
    .select()
    .from(app)
    .where(and(eq(app.id, appId), eq(app.ownerId, userId)))
    .limit(1)
    .for("update");
  return row ?? null;
}

/** Edit a draft's details. Once an app is matching or testing, its testers rely on them. */
export async function updateDraft(userId: string, appId: string, data: AppData): Promise<SetupResult<App>> {
  return db.transaction(async (tx) => {
    const own = await ownApp(tx, userId, appId);
    if (!own) return NOT_FOUND;
    if (own.status !== "draft") return NOT_DRAFT;
    const [saved] = await tx
      .update(app)
      .set({ ...data, installUrl: data.installUrl ?? null, updatedAt: new Date() })
      .where(eq(app.id, appId))
      .returning();
    return { ok: true, value: saved };
  });
}

/** Tick or untick setup steps, and/or save the group testers join through. */
export async function updateSetup(
  userId: string,
  appId: string,
  patch: { steps: string[]; done: boolean; googleGroupUrl?: string },
): Promise<SetupResult<AppSetupDTO>> {
  return db.transaction(async (tx) => {
    const own = await ownApp(tx, userId, appId);
    if (!own) return NOT_FOUND;
    if (own.status !== "draft") return NOT_DRAFT;

    const now = new Date();
    if (patch.googleGroupUrl) {
      await tx.update(app).set({ googleGroupUrl: patch.googleGroupUrl, updatedAt: now }).where(eq(app.id, appId));
    }

    const [before] = await tx.select().from(appSetup).where(eq(appSetup.appId, appId)).limit(1);
    const steps = new Set(before?.doneSteps);
    for (const id of patch.steps) {
      if (patch.done) steps.add(id);
      else steps.delete(id);
    }
    const next = {
      doneSteps: [...steps],
      reviewSentAt: steps.has("send_review") ? (before?.reviewSentAt ?? now) : null,
      updatedAt: now,
    };
    await tx.insert(appSetup).values({ appId, ...next }).onConflictDoUpdate({ target: appSetup.appId, set: next });
    return {
      ok: true,
      value: { doneSteps: next.doneSteps, reviewSentAt: next.reviewSentAt?.toISOString() ?? null },
    };
  });
}

/** Whether the user is in a cohort that hasn't finished (as an owner or a replacement). */
async function inRunningCohort(tx: Tx, userId: string) {
  const [running] = await tx
    .select({ id: cohortMember.id })
    .from(cohortMember)
    .innerJoin(cohort, eq(cohort.id, cohortMember.cohortId))
    .where(and(eq(cohortMember.userId, userId), isNull(cohort.completedAt), ne(cohortMember.status, "dropped")))
    .limit(1);
  return !!running;
}

/**
 * Finish onboarding: the app enters matchmaking, or the queue when its owner already has an app
 * matching or is in a running cohort. Refused until every Play Console step is ticked, so a cohort
 * only ever contains apps whose developer has confirmed that the closed test is live.
 */
export async function finishSetup(userId: string, appId: string): Promise<SetupResult<App["status"]>> {
  const result = await db.transaction(async (tx): Promise<SetupResult<App["status"]>> => {
    // The cohort lock keeps "one active app per user" true when two apps finish at once.
    await lock(tx);
    const own = await ownApp(tx, userId, appId);
    if (!own) return NOT_FOUND;
    if (own.status !== "draft") return NOT_DRAFT;

    const [setup] = await tx.select().from(appSetup).where(eq(appSetup.appId, appId)).limit(1);
    if (!isSetupComplete({ doneSteps: setup?.doneSteps ?? [], googleGroupUrl: own.googleGroupUrl })) {
      return { ok: false, status: 409, error: "Finish every setup step first" };
    }

    const [active] = await tx
      .select({ id: app.id })
      .from(app)
      .where(and(eq(app.ownerId, userId), inArray(app.status, [...ACTIVE_STATUSES, "queued"])))
      .limit(1);
    const status = active || (await inRunningCohort(tx, userId)) ? "queued" : "in_matchmaking";
    await tx.update(app).set({ status, updatedAt: new Date() }).where(eq(app.id, appId));
    return { ok: true, value: status };
  });

  if (result.ok && result.value === "in_matchmaking") {
    // This may be the 16th member: form the cohort now (race-safe, idempotent).
    const formed = await formCohorts(db);
    if (formed.length) {
      const [fresh] = await db.select({ status: app.status }).from(app).where(eq(app.id, appId));
      return { ok: true, value: fresh.status };
    }
  }
  return result;
}

/**
 * Take an app out of matchmaking or the queue, back to a draft. Its setup progress is kept, so it
 * can rejoin at once. If it was the one matching, the owner's oldest queued app takes its place.
 * Returns the name of that app, if there is one.
 */
export async function removeFromMatching(userId: string, appId: string): Promise<SetupResult<{ nowMatching: string | null }>> {
  return db.transaction(async (tx) => {
    // The cohort lock: either the app is out before a cohort forms, or the cohort has it and we refuse.
    await lock(tx);
    const own = await ownApp(tx, userId, appId);
    if (!own) return NOT_FOUND;
    if (own.status === "testing") {
      return { ok: false, status: 409, error: "This app is already in a cohort. You can leave the cohort from Testing." };
    }
    if (own.status !== "in_matchmaking" && own.status !== "queued") {
      return { ok: false, status: 409, error: "This app isn't in matching" };
    }

    const now = new Date();
    await tx.update(app).set({ status: "draft", updatedAt: now }).where(eq(app.id, appId));

    // Only the matching app holds a place. Removing a queued one frees nothing.
    if (own.status === "queued" || (await inRunningCohort(tx, userId))) return { ok: true, value: { nowMatching: null } };
    const [active] = await tx
      .select({ id: app.id })
      .from(app)
      .where(and(eq(app.ownerId, userId), inArray(app.status, [...ACTIVE_STATUSES])))
      .limit(1);
    const [next] = await tx
      .select({ id: app.id, name: app.name })
      .from(app)
      .where(and(eq(app.ownerId, userId), eq(app.status, "queued")))
      .orderBy(asc(app.createdAt), asc(app.id))
      .limit(1);
    if (active || !next) return { ok: true, value: { nowMatching: null } };
    // The number of owners waiting is unchanged, so this can't complete a cohort.
    await tx.update(app).set({ status: "in_matchmaking", updatedAt: now }).where(eq(app.id, next.id));
    return { ok: true, value: { nowMatching: next.name } };
  });
}

/** Delete a draft and its setup progress for good. Apps that reached a cohort are kept for their reports. */
export async function deleteDraft(userId: string, appId: string): Promise<SetupResult<null>> {
  return db.transaction(async (tx) => {
    const own = await ownApp(tx, userId, appId);
    if (!own) return NOT_FOUND;
    if (own.status !== "draft") {
      return { ok: false, status: 409, error: "Only an app that's still in setup can be deleted" };
    }
    await tx.delete(app).where(eq(app.id, appId));
    return { ok: true, value: null };
  });
}
