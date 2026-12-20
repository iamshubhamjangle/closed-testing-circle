import "server-only";
import { and, countDistinct, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { COHORT_PEERS_CLIENT } from "./constants";
import { app } from "@/db/schema";

/** Other members each app needs in its cohort (cohort of 16 minus yourself). */
export const COHORT_PEERS = COHORT_PEERS_CLIENT;

/** One app per user is matching at a time; extra apps wait in the queue. */
export const ACTIVE_STATUSES = ["in_matchmaking", "testing"] as const;

/** How many other members currently have an app in matchmaking, capped at a full cohort. */
export async function countPeersFound(userId: string) {
  const [row] = await db
    .select({ n: countDistinct(app.ownerId) })
    .from(app)
    .where(and(inArray(app.status, ["in_matchmaking"]), ne(app.ownerId, userId)));
  return Math.min(row.n, COHORT_PEERS);
}
