import type { Profile } from "./profile";

/** A match as seen by one of its users: `profile` is the other person's. */
export interface Match {
  matchId: string;
  matchedAt: string;
  profile: Profile;
}

export interface SwipeRequest {
  targetUserId: string;
  liked: boolean;
}

/** `match` is set only when the swipe completed a mutual "yes". */
export interface SwipeResult {
  matched: boolean;
  match: Match | null;
}
