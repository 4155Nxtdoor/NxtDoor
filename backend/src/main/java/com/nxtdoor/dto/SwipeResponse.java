package com.nxtdoor.dto;

/** {@code match} is set only when this swipe completed a mutual "yes". */
public record SwipeResponse(boolean matched, MatchResponse match) {
    public static SwipeResponse noMatch() {
        return new SwipeResponse(false, null);
    }
}
