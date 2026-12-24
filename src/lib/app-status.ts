import { COHORT_PEERS_CLIENT } from "./constants";

export function statusLabel(status: string, found: number) {
  switch (status) {
    case "in_matchmaking":
      return `Matching (${found}/${COHORT_PEERS_CLIENT} users found)`;
    case "queued":
      return "Queued";
    case "testing":
      return "Testing";
    case "completed":
      return "Completed";
    case "dropped":
      return "Dropped";
    case "draft":
      return "Setting up";
    default:
      return "Ready for matchmaking";
  }
}
