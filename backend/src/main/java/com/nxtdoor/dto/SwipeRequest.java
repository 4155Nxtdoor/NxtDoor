package com.nxtdoor.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

/** {@code liked} is true for "yes" and false for "no". */
public record SwipeRequest(@NotNull UUID targetUserId, @NotNull Boolean liked) {
}
