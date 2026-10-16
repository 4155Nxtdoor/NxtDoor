package com.nxtdoor.dto;

import java.time.Instant;
import java.util.UUID;

/** A match as seen by one of its users: {@code profile} is the other person's. */
public record MatchResponse(UUID matchId, Instant matchedAt, ProfileResponse profile) {
}
